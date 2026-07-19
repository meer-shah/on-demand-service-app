export type AuthStackParams = {
  Login: undefined;
  Signup: undefined;
};

export type CustomerStackParams = {
  Tabs: undefined;
  ServiceDetail: { serviceId: number; serviceName: string };
  Book: { serviceId: number; serviceName: string; providerId: number; providerName: string };
  BookingDetail: { bookingId: number };
};

export type CustomerTabsParams = {
  Home: undefined;
  Bookings: undefined;
  Profile: undefined;
};

export type ProviderTabsParams = {
  Jobs: undefined;
  Services: undefined;
  Availability: undefined;
  Profile: undefined;
};
