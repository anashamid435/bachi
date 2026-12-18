import {
  BadRequestException,
  ValidationError,
  ValidationPipe,
  ValidationPipeOptions,
} from '@nestjs/common';

/**
 * Rules about size. A field that was not sent never gets one of these, so a
 * missing email says it is missing, never "must be shorter than 254
 * characters".
 */
const SIZE_RULES = new Set([
  'maxLength',
  'minLength',
  'isLength',
  'min',
  'max',
  'arrayMinSize',
  'arrayMaxSize',
  'minDate',
  'maxDate',
]);

/**
 * The global validation pipe (set in `main.ts`; never Nest's stock pipe).
 * Strips nothing silently: an unknown field is refused. Each field that fails
 * gets exactly one sentence, the first rule that failed, so rules sharing a
 * sentence never repeat it. For a field that was not sent, size rules are
 * skipped, our own written sentence wins, then a built-in rule.
 */
export class OneMessageValidationPipe extends ValidationPipe {
  constructor(options: ValidationPipeOptions = {}) {
    super({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      ...options,
      exceptionFactory: (errors: ValidationError[]) =>
        new BadRequestException([...new Set(fieldMessages(errors))]),
    });
  }
}

/** One sentence per failing field, nested fields included, in field order. */
export function fieldMessages(
  errors: ValidationError[],
  parentPath = '',
): string[] {
  return errors.flatMap((error) => {
    const path = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;
    const own = error.constraints ? [messageFor(error, path)] : [];
    return [...own, ...fieldMessages(error.children ?? [], path)];
  });
}

function messageFor(error: ValidationError, path: string): string {
  const constraints = error.constraints ?? {};
  if (constraints.whitelistValidation) {
    return `${path} is not a field this request takes.`;
  }
  // class-validator lists rules bottom decorator first; read them as written.
  const rules = Object.entries(constraints).reverse();
  if (error.value !== undefined) {
    return rules[0][1];
  }
  const unsized = rules.filter(([rule]) => !SIZE_RULES.has(rule));
  const written = unsized.find(([, message]) =>
    isWrittenSentence(message, error.property),
  );
  return (written ?? unsized[0] ?? rules[0])[1];
}

/** Built-in messages start with the property's name; ours are sentences. */
function isWrittenSentence(message: string, property: string): boolean {
  return !(
    message.startsWith(`${property} `) ||
    message.startsWith('each value in ') ||
    message.startsWith('nested property ') ||
    message.startsWith('property ')
  );
}
