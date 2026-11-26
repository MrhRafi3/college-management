import { Module } from '@nestjs/common';
import { AdminStudentsController } from './admin-students.controller.js';
import { StudentsController } from './students.controller.js';

@Module({
  controllers: [StudentsController, AdminStudentsController],
})
export class StudentsModule {}
