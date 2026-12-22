// Turns login service errors into something a student can act on.
export function authErrorMessage(error) {
  if (error.name === 'AuthRetryableFetchError') return "We can't reach HOSA+ right now. Check your internet connection and try again in a few minutes."
  switch (error.code) {
    case 'invalid_credentials': return "That email and password don't match. Check both, or use Forgot password."
    case 'user_already_exists':
    case 'email_exists': return 'That email already has an account. Log in, or use Forgot password.'
    case 'email_not_confirmed': return 'Open the email we sent when you signed up and tap the link, then log in. Check spam if you don\'t see it.'
    case 'otp_expired': return 'That code is wrong or has expired. Check it, or send a new one.'
    case 'same_password': return 'That is your old password. Choose a different one.'
    case 'weak_password': return 'That password is too easy to guess. Try a longer one.'
    case 'email_address_not_authorized':
    case 'unexpected_failure': return "We couldn't send the email. Ask a chapter officer for help."
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return 'Too many tries. Wait a few minutes, then try again.'
    default: return error.message
  }
}
