import type { ReactNode } from 'react';
import { View } from 'react-native';
export const SafeAreaProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
export const SafeAreaView = View;
