// Tailwind 配置：从 index.html 里原来的内联 tailwind.config 搬过来的。
// 改了 index.html 里的 class 之后，要重新生成 tailwind.css，见 scripts/build-css.sh。
module.exports = {
  content: ['./index.html', './*.js'],
  theme: {
    // 圆角只留这几档，数值在 index.html 的 :root 里。rounded-md / xl / 2xl 不再存在
    borderRadius: {
      none: '0',
      DEFAULT: 'var(--radius-box)',
      lg: 'var(--radius-ui)',
      full: '9999px',
    },
    extend: {
      fontFamily: {
        mono: ['var(--font-mono)'],
// 三款字体都指向 index.html :root 里的变量，改字体只改那一处
        sans: ['var(--font-body)'],
        inter: ['var(--font-body)'],
        display: ['var(--font-display)'],
      },
      colors: {
        purple: {
          50: '#f0f0fd', 100: '#e4e2fb', 200: '#cfc9f7', 300: '#b1a4f1',
          400: '#8f77e9', 500: '#724ee0', 600: '#6733ea', 700: '#5824cd',
          800: '#481fa7', 900: '#3d1a88', 950: '#250e5e',
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-15px)' },
        },
      },
    },
  },
};
