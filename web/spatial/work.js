// An illustration of stability improving as fixes ship. Not measured data.
export const CURVE = Array.from({ length: 30 }, (_, i) => .06 + .94 / (1 + Math.exp(-(i - 12) / 2.6)) + .012 * Math.sin(i * 1.9));

// Typical parts of an app, drawn from shopping and healthcare work in general.
export const MODULES = ['Home', 'Catalogue', 'Search', 'Cart', 'Checkout', 'Orders', 'Payments', 'Delivery', 'Reviews', 'Offers', 'Account', 'Sign in', 'Addresses', 'Onboarding', 'Languages', 'Settings', 'Alerts', 'Chat', 'Calls', 'Bookings', 'Records', 'Reports', 'Support', 'Maps'];
