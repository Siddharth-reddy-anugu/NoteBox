import type { Address } from '../types'

export const EMPTY_ADDRESS: Address = {
  fullName: '',
  phone: '',
  line1: '',
  city: '',
  state: '',
  zip: '',
  country: 'India',
}

export function validateAddress(a: Address): Record<string, string> {
  const e: Record<string, string> = {}
  if (a.fullName.trim().length < 2) e.fullName = 'Enter the recipient name.'
  if (!/^[0-9+\-\s()]{7,15}$/.test(a.phone.trim())) e.phone = 'Enter a valid phone number.'
  if (a.line1.trim().length < 5) e.line1 = 'Enter the street address.'
  if (a.city.trim().length < 2) e.city = 'Enter the city.'
  if (a.state.trim().length < 2) e.state = 'Enter the state.'
  if (!/^[A-Za-z0-9\- ]{4,10}$/.test(a.zip.trim())) e.zip = 'Enter a valid postal code.'
  if (a.country.trim().length < 2) e.country = 'Enter the country.'
  return e
}
