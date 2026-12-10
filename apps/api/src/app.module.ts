import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { AppConfigModule } from './config/app-config.module';
import { DatabaseModule } from './database/database.module';
import { CryptoModule } from './infra/crypto/crypto.module';
import { MailModule } from './infra/mail/mail.module';
import { QueueModule } from './infra/queue/queue.module';
import { StorageModule } from './infra/storage/storage.module';
import { AiModule } from './modules/ai/ai.module';
import { AnswersModule } from './modules/answers/answers.module';
import { AssignmentsModule } from './modules/assignments/assignments.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { CommentsModule } from './modules/comments/comments.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { DomainsModule } from './modules/domains/domains.module';
import { ExportModule } from './modules/export/export.module';
import { FrameworksModule } from './modules/frameworks/frameworks.module';
import { HealthModule } from './modules/health/health.module';
import { IngestionModule } from './modules/ingestion/ingestion.module';
import { KnowledgeHubModule } from './modules/knowledge-hub/knowledge-hub.module';
import { LearningModule } from './modules/learning/learning.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { PipelineModule } from './modules/pipeline/pipeline.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { RfpLibraryModule } from './modules/rfp-library/rfp-library.module';
import { RfpsModule } from './modules/rfps/rfps.module';
import { SearchModule } from './modules/search/search.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    AppConfigModule,
    CryptoModule,
    DatabaseModule,
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    StorageModule,
    MailModule,
    QueueModule,
    AuthModule,
    HealthModule,
    OrganizationsModule,
    UsersModule,
    CategoriesModule,
    DomainsModule,
    FrameworksModule,
    KnowledgeHubModule,
    DocumentsModule,
    SearchModule,
    AiModule,
    RfpsModule,
    RfpLibraryModule,
    IngestionModule,
    QuestionsModule,
    AnswersModule,
    AssignmentsModule,
    ReviewsModule,
    CommentsModule,
    PipelineModule,
    ExportModule,
    NotificationsModule,
    DashboardModule,
    LearningModule,
    AuditModule,
    WorkspaceModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  ],
})
export class AppModule {}