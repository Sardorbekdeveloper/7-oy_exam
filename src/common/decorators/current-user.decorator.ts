import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const type = ctx.getType<'http' | 'graphql'>();
    let request: any;
    if (type === 'graphql') {
      const { GqlExecutionContext } = require('@nestjs/graphql');
      const gqlCtx = GqlExecutionContext.create(ctx);
      request = gqlCtx.getContext().req;
    } else {
      request = ctx.switchToHttp().getRequest();
    }
    const user = request?.user as AuthUser;
    return data ? user?.[data] : user;
  },
);
