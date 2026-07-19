import { createNavigationContainerRef } from '@react-navigation/native';
import type { CustomerStackParams } from './types';

// Lets code outside the component tree (the notification tap listener) navigate.
export const navigationRef = createNavigationContainerRef<CustomerStackParams>();
