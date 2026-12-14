export class AppError extends Error {
  /**
   * @param {number} statusCode HTTP status code
   * @param {string} code Machine-readable error code
   * @param {string} message Human-readable error message
   * @param {Array<object>} [details] Optional validation/field details
   */
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, this.constructor);
  }
}
