import { applyDecorators, Type } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiProperty,
  ApiPropertyOptional,
  getSchemaPath,
} from '@nestjs/swagger';

export class ApiSuccessEnvelopeDto<TData> {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  data!: TData;

  @ApiPropertyOptional({ type: String, example: 'Operation completed successfully' })
  message?: string;
}

export class ApiErrorDetailDto {
  @ApiProperty({ type: String, example: 'VALIDATION_ERROR' })
  code!: string;

  @ApiProperty({ type: String, example: 'Request validation failed' })
  message!: string;
}

export class ApiErrorEnvelopeDto {
  @ApiProperty({ type: Boolean, example: false })
  success!: false;

  @ApiProperty({ type: () => ApiErrorDetailDto })
  error!: ApiErrorDetailDto;
}

export const ApiEnvelopeOkResponse = <TModel extends Type<unknown>>(model: TModel) =>
  applyDecorators(
    ApiExtraModels(ApiSuccessEnvelopeDto, model),
    ApiOkResponse({
      schema: {
        allOf: [
          { $ref: getSchemaPath(ApiSuccessEnvelopeDto) },
          {
            properties: {
              data: { $ref: getSchemaPath(model) },
            },
            required: ['data'],
          },
        ],
      },
    }),
  );
