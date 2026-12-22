import { handleSendSms } from './handler.ts'

Deno.serve((req) =>
  handleSendSms(req, {
    hookSecret: Deno.env.get('SEND_SMS_HOOK_SECRET') ?? '',
    apiKey: Deno.env.get('TWOFACTOR_API_KEY') ?? '',
    template: Deno.env.get('TWOFACTOR_TEMPLATE') ?? '',
  }))
