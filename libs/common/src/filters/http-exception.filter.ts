import { ArgumentsHost, ExceptionFilter, HttpException } from "@nestjs/common";
import { Request, Response } from "express";

export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request: Request = ctx.getRequest();
    const response: Response = ctx.getResponse();
    const status = exception.getStatus();
    const error = exception.getResponse();
    response.status(status).json({
      message: typeof error === "string" ? error : (error as any).message,
      path: request.path,
      success: false,
      timestamp: new Date().toDateString(),
      status,
    });
  }
}
