import { abbreviateLogger } from './sourceFields.ts';

describe('abbreviateLogger', () => {
  it('shortens long package names the way Logback does', () => {
    expect(abbreviateLogger('com.example.shop.checkout.CheckoutControllerAdvice')).toBe(
      'c.e.s.c.CheckoutControllerAdvice',
    );
  });

  it('leaves short or already-abbreviated names alone', () => {
    expect(abbreviateLogger('c.e.order.service.UserService')).toBe('c.e.order.service.UserService');
    expect(abbreviateLogger('app.Main')).toBe('app.Main');
  });
});
