import type { InteractivityProps } from '@threlte/extras';

declare global {
  namespace App {
    interface Locals {}
    interface PageData {}
    interface Error {}
    interface Platform {}
  }

  namespace Threlte {
    interface UserProps extends InteractivityProps {}
  }
}

export {};
