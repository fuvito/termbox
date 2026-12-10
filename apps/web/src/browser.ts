// Safari (on a Mac, iPhone or iPad) is the browser that may delete a website's data after about a
// week without a visit. Other browsers that run on Apple's engine report themselves differently.
export function isSafari(userAgent: string): boolean {
  return /Safari\//.test(userAgent) && !/(Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg|OPR|Android)/.test(userAgent)
}
