import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import {
  HttpExceptionFilter,
  ResponseInterceptor,
  SERVICES_PORTS,
} from "@app/common";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const NODE_ENV = config.get<string>("NODE_ENV");

  app.setGlobalPrefix("/api");
  const swaggerConfig = new DocumentBuilder()
    .setTitle("Nest Kafka API")
    .setDescription("Nest + Postgres + Redis + Kafka API")
    .setVersion("1.0")
    .addTag("auth", "Authentication endpoints")
    .addTag("ticket", "ticket endpoints")
    .addTag("events", "events endpoints")
    .addTag("notifications", "notifications with kafka(hybrid module)")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        name: "JWT",
        description: "Enter JWT token",
        in: "header",
      },
      "JWT-auth",
    )
    .addServer("http://localhost:3000", "Local")
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("/api/docs", app, document, {
    swaggerOptions: {
      persistAuthorization: true, // Keep token after refresh
    },
    customSiteTitle: "NestKafka API Docs",
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      enableDebugMessages: NODE_ENV === "development",
      whitelist: true,
      transformOptions: {
        enableImplicitConversion: true, // for using transform for dtos
      },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
  await app.listen(SERVICES_PORTS.API_GATEWAY);
  console.log(
    `api gateway is running on port ${SERVICES_PORTS.API_GATEWAY} 🦜`,
  );
  console.log("Swagger UI available at: http://localhost:3000/api/docs 📄");
}
bootstrap();
