import { SERVICES_PORTS, WinstonLogger } from "@app/common";
import { LoginDto, RegisterDto } from "@app/common/dtos";
import { DatabaseService, users } from "@app/database";
import { KAFKA_SERVICE, KAFKA_TOPICS } from "@app/kafka";
import {
  ConflictException,
  Inject,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import { ClientKafka } from "@nestjs/microservices";
import { eq } from "drizzle-orm";
import * as bcrypt from "bcrypt";
import { JwtService } from "@nestjs/jwt";

@Injectable()
export class AuthServiceService implements OnModuleInit {
  constructor(
    @Inject(KAFKA_SERVICE) private readonly kafkaClient: ClientKafka,
    private readonly databaseService: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly logger: WinstonLogger,
  ) {}

  getHello(): string {
    return `auth service is running on port ${SERVICES_PORTS.AUTH_SERVICE}`;
  }

  async onModuleInit() {
    // connect to kafka on module init
    await this.kafkaClient.connect();
    this.logger.log("AuthService: Kafka connection established.");
  }

  async register(data: RegisterDto) {
    const [existingUser] = await this.databaseService.db
      .select()
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (existingUser) {
      this.logger.warn(
        `Registration attempt failed: User already exists for email: ${data.email}`,
      );
      throw new ConflictException("user already exists");
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);
    const [newUser] = await this.databaseService.db
      .insert(users)
      .values({
        ...data,
        password: hashedPassword,
        role: "USER",
      })
      .returning();

    this.logger.log(`New user registered successfully. User ID: ${newUser.id}`);

    this.kafkaClient.emit(KAFKA_TOPICS.USER_REGISTERED, {
      userId: newUser.id,
      email: newUser.email,
      name: newUser.name,
      timestamp: new Date().toISOString(),
    });

    return {
      message: "user registered successfully",
      userId: newUser.id,
    };
  }

  async login(data: LoginDto) {
    const [existingUser] = await this.databaseService.db
      .select()
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (!existingUser) {
      this.logger.warn(
        `Login attempt failed: User not found for email: ${data.email}`,
      );
      throw new UnauthorizedException("invalid credentials");
    }

    const isValidPassword = await bcrypt.compare(
      data.password,
      existingUser.password,
    );

    if (!isValidPassword) {
      this.logger.warn(
        `Login attempt failed: Invalid password for email: ${data.email}`,
      );
      throw new UnauthorizedException("invalid credentials");
    }

    this.kafkaClient.emit(KAFKA_TOPICS.USER_LOGIN, {
      userId: existingUser.id,
      timestamp: new Date().toISOString(),
    });

    const token = this.jwtService.sign({
      sub: existingUser.id,
      email: existingUser.email,
    });

    this.logger.log(`User logged in successfully. User ID: ${existingUser.id}`);

    return {
      access_token: token,
      user: {
        id: existingUser.id,
        email: existingUser.email,
        name: existingUser.name,
        role: existingUser.role,
      },
    };
  }

  async getProfile(userId: string) {
    const [user] = await this.databaseService.db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      this.logger.warn(
        `Profile retrieval failed: User ID not found: ${userId}`,
      );
      throw new UnauthorizedException("User not found");
    }
    this.logger.log(
      `Profile requested and retrieved successfully for User ID: ${userId}`,
    );
    return user;
  }
}
