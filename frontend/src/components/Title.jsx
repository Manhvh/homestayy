import React from 'react'

const Title = ({ title, subTitle, align, font }) => {
  return (
    <div
      className={`flex flex-col justify-center items-center text-center ${
        align === 'left' ? 'md:items-start md:text-left' : ''
      }`}
    >
      <h1 className={`text-2xl sm:text-[26px] font-bold tracking-tight text-gray-800 ${font || ''}`}>
        {title}
      </h1>
      {subTitle && (
        <p className="text-sm text-gray-500 mt-1 max-w-3xl leading-relaxed">
          {subTitle}
        </p>
      )}
    </div>
  )
}

export default Title
