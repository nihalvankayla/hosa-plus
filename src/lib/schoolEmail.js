// School systems often block sign-up emails, so accounts made with a school address never get
// confirmed. This spots the usual school domains without listing any one school.
const LABEL = /(^|[-.])[a-z0-9]*k-?12([-.]|$)|(^|[-.])(schools?|students?|stu|isd|usd|pupils?)([-.]|$)|[a-z0-9]{2,}(isd|schools)\.[a-z.]+$|\.edu(\.[a-z]{2})?$|\.sch\.[a-z]{2}$/

export function isSchoolEmail(email) {
  const domain = String(email).trim().toLowerCase().split('@')[1] || ''
  return LABEL.test(domain)
}
export const SCHOOL_EMAIL_MESSAGE = "That looks like a school email. Schools often block the email you need to finish signing up. Use a personal one instead, like Gmail, iCloud, or Outlook."
