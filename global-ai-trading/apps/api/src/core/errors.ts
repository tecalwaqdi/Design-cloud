import { HttpException } from '@nestjs/common';
export class AppError extends HttpException {
  constructor(public code: string, status = 400, public detail?: unknown) {
    super({ code, detail }, status);
  }
}
export const notFound = (what: string) => new AppError('NOT_FOUND', 404, what);
