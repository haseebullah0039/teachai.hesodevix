/** The Hosting.com purchase walkthrough shown to students (dashboard). `coupon`/`plan`/`provider` come from the campaign settings. */
export type Step = { title: string; detail?: string; warn?: boolean };
export function purchaseSteps(o: { provider: string; plan: string; coupon: string; hostingEmail: string }): Step[] {
  const plan = o.plan.replace(/ plan$/i, '');
  return [
    { title: 'Copy your referral link', detail: 'Open “Hosting Referral & Coupon” in your dashboard and tap Copy Referral Link.' },
    { title: 'Open Google Chrome and start an Incognito window', detail: 'Press Ctrl + Shift + N on a computer, or choose “New Incognito tab” from the Chrome menu on your phone.' },
    { title: 'Paste the referral link', detail: `Paste it into the Incognito window and press Enter. The ${o.provider} website opens through our referral.` },
    { title: `Select the ${plan} Plan`, detail: `Only the ${o.provider} ${o.plan} counts for this campaign.` },
    { title: `Apply our coupon code ${o.coupon}`, detail: 'Enter the code exactly as shown (copy it from your dashboard) and apply it.' },
    { title: 'Proceed to checkout and add your billing address', detail: `Create your ${o.provider} account using your hosting purchase email: ${o.hostingEmail}.` },
    { title: 'Add your payment details', detail: 'Enter the card number, expiry date (MM/YY) and CVV. Use a debit or credit card that is enabled for international transactions — a bank card or a NayaPay card.' },
    { title: 'Which cards work and which do not', detail: 'NayaPay cards work. JazzCash, UPaisa and SadaPay cards do NOT work for this payment — do not use them.', warn: true },
    { title: 'Complete the payment and wait for “Order complete”', detail: 'You should see an order confirmation page. Do not close it yet.' },
    { title: 'Take a screenshot or photo of the confirmation', detail: 'Use your mobile (screenshot or camera) to capture the whole “order complete / confirmed” page.' },
    { title: `Log in to your ${o.provider} account and download the invoice`, detail: 'Open your account → Billing / Invoices → download the invoice as a PDF.' },
    { title: 'Submit your documents in this portal', detail: 'Go to “Submit Purchase Details”, upload the invoice PDF and the screenshot, and add your refund payment details.' },
  ];
}
