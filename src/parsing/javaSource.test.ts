import { extractJavaSource } from './javaSource.ts';

describe('extractJavaSource', () => {
  it('reads the Spring Boot default layout', () => {
    expect(
      extractJavaSource(
        '18420 --- [nio-8080-exec-1] c.e.order.security.JwtAuthFilter        : Authenticated user',
      ),
    ).toEqual({
      message: 'Authenticated user',
      level: null,
      fields: {
        pid: '18420',
        thread: 'nio-8080-exec-1',
        logger: 'c.e.order.security.JwtAuthFilter',
      },
    });
  });

  it('trims padded thread names', () => {
    expect(extractJavaSource('18420 --- [           main] o.s.b.App  : Started')?.fields).toEqual({
      pid: '18420',
      thread: 'main',
      logger: 'o.s.b.App',
    });
  });

  it('reads the Spring Boot 3.2+ layout with an application name', () => {
    expect(extractJavaSource('18420 --- [orders] [main] o.s.b.App : Started')?.fields).toEqual({
      pid: '18420',
      app: 'orders',
      thread: 'main',
      logger: 'o.s.b.App',
    });
  });

  it('reads the Logback default layout, where the level comes after the thread', () => {
    expect(extractJavaSource('[main] WARN  com.example.shop.Stock - Low stock')).toEqual({
      message: 'Low stock',
      level: 'warn',
      fields: { thread: 'main', logger: 'com.example.shop.Stock' },
    });
  });

  it('reads "[thread] logger - message"', () => {
    expect(extractJavaSource('[worker-2] com.example.Job - done')).toEqual({
      message: 'done',
      level: null,
      fields: { thread: 'worker-2', logger: 'com.example.Job' },
    });
  });

  it('reads "logger - message"', () => {
    expect(extractJavaSource('com.example.shop.Application - Started in 4.2 seconds')).toEqual({
      message: 'Started in 4.2 seconds',
      level: null,
      fields: { logger: 'com.example.shop.Application' },
    });
  });

  it('leaves ordinary messages alone', () => {
    expect(extractJavaSource('Server started - ready')).toBeNull();
    expect(extractJavaSource('[ROLE_USER] granted')).toBeNull();
    expect(extractJavaSource('disk gone')).toBeNull();
    expect(extractJavaSource('api.example.com - 200 OK')).toBeNull();
    expect(extractJavaSource('v1.2.3 - released')).toBeNull();
  });
});
