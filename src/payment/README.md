# Payment Module

This module provides a flexible payment integration with Alipay and WeChat Pay, supporting both subscription and one-time payments for the Chinese market.

## Structure

- `/payment/types.ts` - Type definitions for the payment module
- `/payment/index.ts` - Main payment interface and global provider instance
- `/payment/provider/alipay.ts` - Alipay payment provider implementation
- `/payment/provider/wechat.ts` - WeChat Pay payment provider implementation
- `/actions/create-checkout-session.ts` - Server action for creating checkout sessions
- `/actions/create-customer-portal-session.ts` - Server action for creating customer portal sessions
- `/actions/get-lifetime-statue.ts` - Server action for checking user lifetime membership status
- `/actions/get-active-subscription.ts` - Server action for getting active subscription data
- `/app/api/webhooks/alipay/route.ts` - API route for Alipay webhook events
- `/app/api/webhooks/wechat/route.ts` - API route for WeChat Pay webhook events
- `/app/[locale]/(marketing)/payment/success/page.tsx` - Success page for completed checkout
- `/app/[locale]/(marketing)/payment/cancel/page.tsx` - Cancel page for abandoned checkout
- `/components/payment/checkout-button.tsx` - Button component to initiate checkout
- `/components/payment/customer-portal-button.tsx` - Button component to access payment customer portal
- `/components/payment/payment-method-selector.tsx` - Component to select payment method (Alipay/WeChat)
- `/components/payment/payment-icons.tsx` - SVG icons for domestic payment providers
- `/components/payment/pricing-card.tsx` - Component to display a single pricing plan
- `/components/payment/pricing-table.tsx` - Component to display all pricing plans
- `/app/[locale]/(marketing)/pricing/page.tsx` - Pricing page using the pricing table component
- `/app/[locale]/(dashboard)/settings/billing/page.tsx` - Account billing page to manage subscriptions

## Environment Variables

The following environment variables are required:

```
# Alipay Configuration
ALIPAY_APP_ID=your_alipay_app_id
ALIPAY_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
your_application_private_key
-----END PRIVATE KEY-----"
ALIPAY_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----
alipay_public_key
-----END PUBLIC KEY-----"
ALIPAY_GATEWAY=https://openapi.alipaydev.com/gateway.do

# WeChat Pay Configuration (Optional)
WECHAT_APP_ID=your_wechat_app_id
WECHAT_MCH_ID=your_wechat_merchant_id
WECHAT_API_KEY=your_wechat_api_key

# Price IDs for different plans (Optional, has default values)
NEXT_PUBLIC_ALIPAY_PRICE_PRO_MONTHLY=alipay_pro_monthly
NEXT_PUBLIC_ALIPAY_PRICE_PRO_YEARLY=alipay_pro_yearly
NEXT_PUBLIC_ALIPAY_PRICE_LIFETIME=alipay_lifetime
NEXT_PUBLIC_ALIPAY_PRICE_CREDITS_BASIC=alipay_credits_basic
NEXT_PUBLIC_ALIPAY_PRICE_CREDITS_STANDARD=alipay_credits_standard
NEXT_PUBLIC_ALIPAY_PRICE_CREDITS_PREMIUM=alipay_credits_premium
NEXT_PUBLIC_ALIPAY_PRICE_CREDITS_ENTERPRISE=alipay_credits_enterprise
```

## Payment Plans

Payment plans are defined in `src/config/website.tsx`. Each plan can have multiple pricing options (monthly, yearly, one-time) with the following structure:

```typescript
// In src/config/website.tsx
export const websiteConfig = {
  // ...other config
  payment: {
    provider: 'alipay', // or 'wechat'
  },
  price: {
    plans: {
      free: {
        id: "free",
        prices: [],
        isFree: true,
        isLifetime: false,
      },
      pro: {
        id: "pro",
        prices: [
          {
            type: PaymentTypes.SUBSCRIPTION,
            priceId: process.env.NEXT_PUBLIC_ALIPAY_PRICE_PRO_MONTHLY || 'alipay_pro_monthly',
            amount: 29,
            currency: "CNY",
            interval: PlanIntervals.MONTH,
          },
          {
            type: PaymentTypes.SUBSCRIPTION,
            priceId: process.env.NEXT_PUBLIC_ALIPAY_PRICE_PRO_YEARLY || 'alipay_pro_yearly',
            amount: 299,
            currency: "CNY",
            interval: PlanIntervals.YEAR,
          },
        ],
        isFree: false,
        isLifetime: false,
        recommended: true,
      },
      lifetime: {
        id: "lifetime",
        prices: [
          {
            type: PaymentTypes.ONE_TIME,
            priceId: process.env.NEXT_PUBLIC_ALIPAY_PRICE_LIFETIME || 'alipay_lifetime',
            amount: 599,
            currency: "CNY",
          },
        ],
        isFree: false,
        isLifetime: true,
      }
    }
  }
}
```

## Server Actions

The payment module uses server actions for payment operations:

### In `/actions/create-checkout-session.ts`:

```typescript
// Create a checkout session
export const createCheckoutAction = userActionClient
  .schema(checkoutSchema)
  .action(async ({ parsedInput }) => {
    // Implementation details for Alipay/WeChat Pay
    // Returns { success: true, data: { url, id } } or { success: false, error }
  });

// Create a customer portal session
export const createPortalAction = userActionClient
  .schema(portalSchema)
  .action(async ({ parsedInput }) => {
    // Implementation details for payment provider portal
    // Returns { success: true, data: { url } } or { success: false, error }
  });
```

## Core Components

### CheckoutButton

Creates a payment checkout session and redirects the user:

```tsx
<CheckoutButton
  planId="pro"
  priceId="alipay_pro_monthly"
  metadata={{ userId: "user_123" }}
  variant="default"
  size="default"
>
  订阅
</CheckoutButton>
```

### CustomerPortalButton

Redirects the user to the payment provider customer portal:

```tsx
<CustomerPortalButton
  userId="user_123"
  returnUrl="/account/billing"
  variant="outline"
  size="default"
>
  管理订阅
</CustomerPortalButton>
```

### PaymentMethodSelector

Allows users to select their preferred payment method:

```tsx
<PaymentMethodSelector
  selectedMethod="alipay"
  onMethodChange={(method) => setSelectedMethod(method)}
  availableMethods={['alipay', 'wechat']}
/>
```

### PricingTable

Displays all pricing plans with payment method selection:

```tsx
<PricingTable
  plans={plans}
  email="user@example.com"
  metadata={{ userId: "user_123" }}
  currentPlanId="pro"
/>
```

## Webhooks

Payment webhook events are handled via dedicated API routes:

- `/app/api/webhooks/alipay/route.ts` - Handles Alipay notifications
- `/app/api/webhooks/wechat/route.ts` - Handles WeChat Pay notifications

The webhook handlers process events like:

### Alipay Events:
- `TRADE_SUCCESS` - Payment completed successfully
- `TRADE_CLOSED` - Payment closed or cancelled
- `TRADE_FINISHED` - Payment transaction finished

### WeChat Pay Events:
- `TRANSACTION.SUCCESS` - Payment completed successfully
- `TRANSACTION.CLOSED` - Payment closed or cancelled
- `REFUND.SUCCESS` - Refund processed successfully

## Integration Steps

1. Set up Alipay merchant account and get API credentials from https://open.alipay.com
2. (Optional) Set up WeChat Pay merchant account from https://pay.weixin.qq.com
3. Create application private key and get Alipay public key
4. Add environment variables to your project
5. Set up webhook endpoints in your payment provider dashboards:
   - `https://your-domain.com/api/webhooks/alipay`
   - `https://your-domain.com/api/webhooks/wechat`
6. Configure your pricing plans in the website configuration
7. Use the payment components where needed

## Error Handling

The payment module includes error handling for:

- Missing environment variables
- Failed checkout session creation
- Invalid webhook signatures
- Payment provider API failures
- User permission checks
- Network/connectivity issues

## Testing

### Alipay Sandbox Testing

Use Alipay's sandbox environment with test accounts:

1. Set `ALIPAY_GATEWAY=https://openapi.alipaydev.com/gateway.do`
2. Use sandbox credentials from https://open.alipay.com/develop/sandbox/app
3. Test with provided sandbox buyer accounts

### WeChat Pay Testing

Use WeChat Pay's testing environment:

1. Configure test merchant account
2. Use test app credentials
3. Test with sandbox payment scenarios

## Global Functions

The main payment interface in `/payment/index.ts` provides these global functions:

```typescript
// Create a checkout session for a plan
createCheckout(params: CreateCheckoutParams): Promise<CheckoutResult>;

// Create a credit checkout session
createCreditCheckout(params: CreateCreditCheckoutParams): Promise<CheckoutResult>;

// Create a customer portal session
createCustomerPortal(params: CreatePortalParams): Promise<PortalResult>;

// Get a customer by ID
getCustomer(params: GetCustomerParams): Promise<Customer | null>;

// Get subscriptions for a user
getSubscriptions(params: GetSubscriptionsParams): Promise<Subscription[]>;

// Handle a webhook event
handleWebhookEvent(payload: string, signature: string, provider: string): Promise<void>;
```

## Security Considerations

- All webhook endpoints verify signatures from payment providers
- Private keys are stored securely in environment variables
- Payment data is encrypted in transit and at rest
- User data is validated before processing payments
- Rate limiting is implemented on webhook endpoints

## Localization

The payment module supports Chinese localization:

- All payment interfaces are in Chinese
- Currency is displayed in CNY (人民币)
- Error messages are localized
- Payment method names are in Chinese (支付宝支付, 微信支付)