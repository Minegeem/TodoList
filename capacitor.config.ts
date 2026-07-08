import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.quentin.todolist',
  appName: 'TodoList',
  webDir: 'dist/todoListweb/browser/',
  server: {
    androidScheme: 'http'
  }
};

export default config;
