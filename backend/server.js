import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { fileURLToPath } from 'url';
import connectDB from './configs/db.js';
import { syncDatabase, User } from './models/index.js';
import { verifyMailer } from './configs/nodemailer.js';
import { verifyCloudinary, isCloudinaryConfigured } from './configs/cloudinary.js';
import { seedDatabase } from './database/seeder.js';
import { expireStaleBookings } from './controllers/bookingController.js';
import swaggerSpec from './docs/swaggerSpec.js';
import authRouter from './routes/authRoutes.js';
import userRouter from './routes/userRoutes.js';
import hotelRouter from './routes/hotelRoutes.js';
import roomRouter from './routes/roomRoutes.js';
import bookingRouter from './routes/bookingRoutes.js';
import reviewRouter from './routes/reviewRoutes.js';
import categoryRouter from './routes/categoryRoutes.js';
import adminRouter from './routes/adminRoutes.js';
import paymentRouter from './routes/paymentRoutes.js';

const app = express();
app.set('trust proxy', 1);

// Security HTTP headers (allow cross-origin images from /uploads and Swagger UI assets)
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: false,
    })
);

app.use(
    cors({
        origin: process.env.FRONTEND_URL
            ? process.env.FRONTEND_URL.split(',').map((u) => u.trim())
            : '*',
        credentials: true,
    })
);

// Rate limiting on sensitive authentication & OTP endpoints (relaxed in test environment)
const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'test' ? 1000 : 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Bạn đã gửi quá nhiều yêu cầu xác thực. Vui lòng thử lại sau ít phút.',
    },
});

// Rate limiting on booking creation to mitigate room-hoarding abuse
const bookingRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'test' ? 1000 : 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Bạn đã gửi quá nhiều yêu cầu đặt phòng trong thời gian ngắn. Vui lòng thử lại sau ít phút.',
    },
});

// Serve uploaded images statically with defense-in-depth anti-XSS headers
app.use(
    '/uploads',
    express.static('uploads', {
        setHeaders: (res) => {
            res.setHeader('X-Content-Type-Options', 'nosniff');
            res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
        },
    })
);

// Parse JSON request bodies
app.use(express.json({ limit: '2mb' }));

// Lazy one-time DB initialization for serverless runtimes (e.g. Vercel Functions)
// IMPORTANT: Never run sequelize.sync({ alter: true }) on every Serverless cold start —
// running DDL ALTER TABLE across concurrent Lambdas against TiDB Cloud takes ~25-30s and causes FK lock contention.
// Schema sync/seeding on Serverless only runs when explicitly opted in via DB_SYNC_ON_START=true.
let serverlessInitPromise = null;
const ensureServerInitialized = () => {
    if (!serverlessInitPromise) {
        if (process.env.VERCEL && process.env.DB_SYNC_ON_START !== 'true') {
            serverlessInitPromise = Promise.resolve();
        } else {
            serverlessInitPromise = initServer({ skipExternalVerify: Boolean(process.env.VERCEL) }).catch((err) => {
                serverlessInitPromise = null;
                throw err;
            });
        }
    }
    return serverlessInitPromise;
};

app.use('/api', async (req, res, next) => {
    if (process.env.NODE_ENV === 'test' || req.path === '/health') {
        return next();
    }
    try {
        await ensureServerInitialized();
        return next();
    } catch (err) {
        console.error('Serverless init error:', err);
        return res.status(503).json({
            success: false,
            message: 'Máy chủ đang khởi tạo kết nối cơ sở dữ liệu, vui lòng thử lại sau giây lát.',
        });
    }
});

// Swagger / OpenAPI Documentation
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'ManhVHomestay API Docs' }));

app.get('/', (req, res) => res.send('ManhVHomestay API (MySQL) is working....! Xem tài liệu API tại /api-docs'));
app.get('/api/health', (req, res) =>
    res.json({
        status: 'ok',
        storage: isCloudinaryConfigured() ? 'cloudinary' : 'local',
        timestamp: new Date().toISOString(),
    })
);

app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/register', authRateLimiter);
app.use('/api/auth/send-verify-code', authRateLimiter);
app.use('/api/auth/forgot-password', authRateLimiter);
app.use('/api/auth/reset-password', authRateLimiter);
app.use('/api/bookings/book', bookingRateLimiter);

app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/hotels', hotelRouter);
app.use('/api/rooms', roomRouter);
app.use('/api/bookings', bookingRouter);
app.use('/api/reviews', reviewRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/admin', adminRouter);
app.use('/api/payments', paymentRouter);

// 404 Not Found handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Không tìm thấy đường dẫn API: ${req.method} ${req.originalUrl}`,
    });
});

// Global error handler (including Multer / JSON parsing errors)
app.use((err, req, res, _next) => {
    console.error('Unhandled API Error:', err);
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            success: false,
            message: 'Kích thước tệp tải lên vượt quá giới hạn cho phép (10MB).',
        });
    }
    if (err.code === 'INVALID_FILE_TYPE') {
        return res.status(400).json({
            success: false,
            message: err.message || 'Định dạng tệp không hợp lệ.',
        });
    }
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Lỗi máy chủ nội bộ.',
    });
});

// Connect to MySQL / TiDB Cloud, synchronize tables, auto-seed if empty, and verify services
export const initServer = async ({ skipExternalVerify = false } = {}) => {
    await connectDB();
    await syncDatabase();
    if (process.env.AUTO_SEED === 'true') {
        try {
            const count = await User.count();
            if (count === 0) {
                console.log('Database is empty, running initial seed...');
                await seedDatabase();
            }
        } catch (seedErr) {
            console.warn('Auto seed skipped:', seedErr.message);
        }
    }
    await expireStaleBookings();
    if (!skipExternalVerify) {
        await verifyCloudinary();
        await verifyMailer();
    }
};

const isDirectRun =
    process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
    serverlessInitPromise = initServer();
    // Periodically expire abandoned unpaid VNPay bookings and overdue pending bookings every 5 minutes
    const cleanupTimer = setInterval(() => {
        expireStaleBookings();
    }, 5 * 60 * 1000);
    cleanupTimer.unref();

    const PORT = process.env.PORT || 4000;
    app.listen(PORT, () => console.log(`Server is running at localhost:${PORT} (API Docs: http://localhost:${PORT}/api-docs)`));
}

export default app;
