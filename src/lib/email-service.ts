/**
 * Email Service Integration
 * Handles sending emails for payment-related events
 * Supports multiple email providers (SendGrid, Resend, AWS SES, etc.)
 */

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailService {
  sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }>;
}

/**
 * Email service implementation
 * Configure your email provider in environment variables
 */
class EmailServiceImpl implements EmailService {
  private provider: 'sendgrid' | 'resend' | 'ses' | 'none';
  private apiKey?: string;

  constructor() {
    // Determine email provider from environment
    this.provider = (Deno.env.get("EMAIL_PROVIDER") as any) || 'none';
    this.apiKey = Deno.env.get("EMAIL_API_KEY");
  }

  async sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (this.provider === 'none' || !this.apiKey) {
      console.log('Email service not configured. Would send:', options);
      return { success: false, error: 'Email service not configured' };
    }

    try {
      switch (this.provider) {
        case 'sendgrid':
          return await this.sendViaSendGrid(options);
        case 'resend':
          return await this.sendViaResend(options);
        case 'ses':
          return await this.sendViaSES(options);
        default:
          return { success: false, error: 'Unknown email provider' };
      }
    } catch (error) {
      console.error('Email send error:', error);
      return { success: false, error: error.message };
    }
  }

  private async sendViaSendGrid(options: EmailOptions) {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: options.to }] }],
        from: { email: Deno.env.get("EMAIL_FROM") || 'noreply@yourdomain.com' },
        subject: options.subject,
        content: [
          { type: 'text/html', value: options.html },
          ...(options.text ? [{ type: 'text/plain', value: options.text }] : []),
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`SendGrid error: ${error}`);
    }

    return { success: true, messageId: response.headers.get('x-message-id') || undefined };
  }

  private async sendViaResend(options: EmailOptions) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: Deno.env.get("EMAIL_FROM") || 'noreply@yourdomain.com',
        to: [options.to],
        subject: options.subject,
        html: options.html,
        text: options.text,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`Resend error: ${data.message || 'Unknown error'}`);
    }

    return { success: true, messageId: data.id };
  }

  private async sendViaSES(options: EmailOptions) {
    // AWS SES implementation would go here
    // Requires AWS SDK setup
    throw new Error('AWS SES not yet implemented');
  }
}

export const emailService = new EmailServiceImpl();

/**
 * Email templates
 */
export const emailTemplates = {
  receipt: (data: { receiptNumber: string; amount: number; tier: string; date: string }) => ({
    subject: `Receipt for ${data.tier} Plan - ${data.receiptNumber}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Payment Receipt</h1>
          </div>
          <div class="content">
            <p>Thank you for your payment!</p>
            <p><strong>Receipt Number:</strong> ${data.receiptNumber}</p>
            <p><strong>Plan:</strong> ${data.tier}</p>
            <p><strong>Amount:</strong> $${data.amount.toFixed(2)}</p>
            <p><strong>Date:</strong> ${data.date}</p>
          </div>
          <div class="footer">
            <p>This is an automated receipt. Please keep this for your records.</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
      Payment Receipt
      
      Receipt Number: ${data.receiptNumber}
      Plan: ${data.tier}
      Amount: $${data.amount.toFixed(2)}
      Date: ${data.date}
      
      Thank you for your payment!
    `,
  }),

  paymentFailed: (data: { tier: string; amount: number; retryUrl: string }) => ({
    subject: 'Payment Failed - Action Required',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #DC2626; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 4px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Payment Failed</h1>
          </div>
          <div class="content">
            <p>We were unable to process your payment for the ${data.tier} plan.</p>
            <p><strong>Amount:</strong> $${data.amount.toFixed(2)}</p>
            <p>Please update your payment method to continue your subscription.</p>
            <p><a href="${data.retryUrl}" class="button">Update Payment Method</a></p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `Payment Failed - Action Required\n\nWe were unable to process your payment for the ${data.tier} plan ($${data.amount.toFixed(2)}).\n\nPlease update your payment method: ${data.retryUrl}`,
  }),

  cancellationConfirmed: (data: { tier: string; endDate: string }) => ({
    subject: 'Subscription Cancellation Confirmed',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .content { padding: 20px; background: #f9f9f9; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="content">
            <p>Your ${data.tier} subscription has been cancelled.</p>
            <p>You will continue to have access until ${data.endDate}.</p>
            <p>We're sorry to see you go! If you change your mind, you can reactivate your subscription anytime.</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `Subscription Cancellation Confirmed\n\nYour ${data.tier} subscription has been cancelled.\n\nYou will continue to have access until ${data.endDate}.`,
  }),
};

