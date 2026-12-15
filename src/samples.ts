// Invented sample logs, one per supported format. Hosts use reserved example
// domains and documentation IP ranges (RFC 5737), so nothing here is real.

export interface SampleLog {
  id: string;
  label: string;
  text: string;
}

const lines = (...rows: string[]) => rows.join('\n');

export const SAMPLE_LOGS: readonly SampleLog[] = [
  {
    id: 'spring',
    label: 'Spring Boot',
    text: lines(
      '2026-03-01T10:15:00.042+01:00  INFO 18420 --- [           main] c.e.shop.ShopApplication                 : Starting ShopApplication using Java 21 with PID 18420',
      '2026-03-01T10:15:00.890+01:00  INFO 18420 --- [           main] o.s.b.w.embedded.tomcat.TomcatWebServer  : Tomcat initialized with port 8080 (http)',
      "2026-03-01T10:15:01.120+01:00 DEBUG 18420 --- [nio-8080-exec-1] c.e.shop.security.JwtAuthFilter          : Authenticated user 'usr_1001' with roles [ROLE_USER]",
      '2026-03-01T10:15:01.200+01:00  INFO 18420 --- [nio-8080-exec-1] c.e.shop.service.UserService             : Loaded session user: {"userId": 1001, "username": "sample_user", "preferences": {"theme": "dark", "emails": false}}',
      '2026-03-01T10:15:01.340+01:00  INFO 18420 --- [nio-8080-exec-1] c.e.shop.controller.CheckoutController   : Checkout requested [traceId=4bf92f35, reqId=req_42] payload: {"amount": 25.40, "currency": "EUR", "items": [{"id": "sku_1192", "qty": 2}]}',
      '2026-03-01T10:15:01.520+01:00  WARN 18420 --- [nio-8080-exec-1] c.e.shop.service.InventoryClient         : Inventory latency 412ms is above the 300ms threshold',
      '2026-03-01T10:15:02.015+01:00 ERROR 18420 --- [nio-8080-exec-1] c.e.shop.service.PaymentService          : Payment authorization failed for orderId=ord_4821',
      'java.lang.IllegalStateException: Payment gateway returned HTTP 502 Bad Gateway',
      '\tat com.example.shop.service.PaymentService.authorize(PaymentService.java:142)',
      '\tat com.example.shop.controller.CheckoutController.checkout(CheckoutController.java:54)',
      'Caused by: java.net.ConnectException: Connection refused: payments.example.internal:8443',
      '\tat java.base/sun.nio.ch.Net.pollConnect(Native Method)',
      '\t... 38 common frames omitted',
      '2026-03-01T10:15:02.180+01:00 TRACE 18420 --- [nio-8080-exec-1] o.s.web.servlet.DispatcherServlet        : Completed 500 INTERNAL_SERVER_ERROR in 840ms',
    ),
  },
  {
    id: 'http',
    label: 'HTTP request',
    text: lines(
      '2026-03-01T10:15:03.100+01:00  INFO 18420 --- [ctor-http-nio-2] c.e.gateway.RequestLoggingFilter         : POST https://api.example.com/v1/password-resets, redirect path: /v1/password-resets/confirm, headers: [host:"api.example.com", content-type:"application/json", content-length:"52", accept:"application/json", user-agent:"Mozilla/5.0 (X11; Linux x86_64)", x-request-id:"0f8a9c2e-7d41-4b6a-9e3f-5a1b2c3d4e5f", accept-language:"en-GB,en;q=0.9"]',
      '2026-03-01T10:15:03.164+01:00  INFO 18420 --- [ctor-http-nio-2] c.e.gateway.RequestLoggingFilter         : Responded 202 in 64ms',
    ),
  },
  {
    id: 'json',
    label: 'JSON lines',
    text: lines(
      '{"time":"2026-03-01T10:15:00.120Z","level":"info","msg":"Server listening","port":8080,"env":"production"}',
      '{"time":"2026-03-01T10:15:02.481Z","level":"debug","msg":"Cache warmed","keys":1284,"durationMs":312}',
      '{"time":"2026-03-01T10:15:04.002Z","level":"info","msg":"GET /api/orders","status":200,"durationMs":18,"requestId":"req_7f3a"}',
      '{"time":"2026-03-01T10:15:05.774Z","level":"warn","msg":"Slow query","table":"orders","durationMs":1450}',
      '{"time":"2026-03-01T10:15:07.310Z","level":"error","msg":"Payment provider timed out","orderId":4821,"attempt":3,"provider":{"name":"examplepay","region":"eu-west"}}',
      '{"time":"2026-03-01T10:15:07.311Z","level":"info","msg":"Retry scheduled","orderId":4821,"inSeconds":30}',
      '{"time":"2026-03-01T10:15:09.900Z","level":"fatal","msg":"Database connection lost","host":"db.example.internal"}',
    ),
  },
  {
    id: 'plain',
    label: 'Plain text + stack trace',
    text: lines(
      '2026-03-01 10:15:00,120 INFO  com.example.shop.Application - Started Application in 4.2 seconds',
      '2026-03-01 10:15:03,551 DEBUG com.example.shop.cart.CartService - Loaded cart for session 8f2c',
      '2026-03-01 10:15:04,010 WARN  com.example.shop.inventory.Stock - Stock for SKU-1192 is below threshold (3 left)',
      '2026-03-01 10:15:06,872 ERROR com.example.shop.checkout.CheckoutController - Checkout failed',
      'java.lang.IllegalStateException: Cart is empty',
      '    at com.example.shop.checkout.CheckoutService.submit(CheckoutService.java:88)',
      '    at com.example.shop.checkout.CheckoutController.post(CheckoutController.java:41)',
      'Caused by: java.lang.NullPointerException: items was null',
      '    at com.example.shop.cart.Cart.items(Cart.java:23)',
      '    ... 12 more',
      '2026-03-01 10:15:07,004 INFO  com.example.shop.checkout.CheckoutController - Returned 409 to client',
    ),
  },
  {
    id: 'logfmt',
    label: 'logfmt',
    text: lines(
      'time=2026-03-01T10:15:00Z level=info msg="worker started" queue=emails concurrency=4',
      'time=2026-03-01T10:15:01Z level=debug msg="job picked up" queue=emails job=9312',
      'time=2026-03-01T10:15:02Z level=info msg="email sent" queue=emails job=9312 durationMs=840',
      'time=2026-03-01T10:15:05Z level=warn msg="rate limited, backing off" queue=emails retryIn=5s',
      'time=2026-03-01T10:15:11Z level=error msg="job failed" queue=emails job=9314 err="smtp: connection refused"',
    ),
  },
  {
    id: 'access',
    label: 'Nginx / Apache access',
    text: lines(
      '203.0.113.9 - - [01/Mar/2026:10:15:00 +0000] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64)"',
      '203.0.113.9 - - [01/Mar/2026:10:15:01 +0000] "GET /assets/app.js HTTP/1.1" 200 84211 "https://shop.example.com/" "Mozilla/5.0 (X11; Linux x86_64)"',
      '198.51.100.23 - - [01/Mar/2026:10:15:03 +0000] "POST /api/login HTTP/1.1" 401 52 "https://shop.example.com/login" "Mozilla/5.0 (Macintosh)"',
      '198.51.100.23 - - [01/Mar/2026:10:15:09 +0000] "POST /api/login HTTP/1.1" 302 0 "https://shop.example.com/login" "Mozilla/5.0 (Macintosh)"',
      '192.0.2.77 - - [01/Mar/2026:10:15:12 +0000] "GET /wp-admin HTTP/1.1" 404 162 "-" "curl/8.5.0"',
      '203.0.113.40 - - [01/Mar/2026:10:15:15 +0000] "GET /api/orders/4821 HTTP/1.1" 502 157 "-" "Mozilla/5.0 (iPhone)"',
    ),
  },
  {
    id: 'syslog',
    label: 'Syslog',
    text: lines(
      '<30>Mar  1 10:15:00 web01 systemd[1]: Started Daily apt download activities.',
      '<38>Mar  1 10:15:02 web01 sshd[2211]: Accepted publickey for deploy from 192.0.2.10 port 52114',
      '<28>Mar  1 10:15:05 web01 kernel: TCP: request_sock_TCP: Possible SYN flooding on port 443.',
      '<27>Mar  1 10:15:09 web01 nginx[812]: upstream timed out while reading response header',
      '<165>1 2026-03-01T10:15:11.003Z web01 billing 4123 INV - Invoice created for order 4821',
      '<10>Mar  1 10:15:13 web01 kernel: Out of memory: Killed process 4123 (billing)',
    ),
  },
];
