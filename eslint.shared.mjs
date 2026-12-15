// ESLint rules shared across the workspaces. Each app's own eslint.config
// keeps its stack setup (Nest, Next, Vite) and spreads in what it needs here.

const PICKER_MESSAGE =
  'Use the shared DatePicker or TimePicker. Native date/time inputs are forbidden.';

/**
 * Website and admin: dates and times go through the shared pickers.
 * Native date/time inputs are refused, and `react-datepicker` may only be
 * imported inside the picker wrappers themselves.
 *
 * @param {string} root the app's source folder, e.g. 'app' or 'src'
 */
export const pickerRules = (root) => [
  {
    files: [`${root}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'JSXAttribute[name.name="type"][value.value=/^(date|time|datetime-local)$/]',
          message: PICKER_MESSAGE,
        },
        {
          selector:
            'JSXAttribute[name.name="type"] > JSXExpressionContainer > Literal[value=/^(date|time|datetime-local)$/]',
          message: PICKER_MESSAGE,
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-datepicker',
              message:
                'Use the shared DatePicker or TimePicker; package imports belong inside their wrappers.',
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      `${root}/**/components/ui/datePicker/**`,
      `${root}/**/components/ui/timePicker/**`,
      `${root}/**/components/ui/dateTimePicker/**`,
    ],
    rules: { 'no-restricted-imports': 'off' },
  },
];
