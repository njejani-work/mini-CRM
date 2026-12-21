import { config } from '../config.js';

// Abstraction: the rest of the app only knows this contract (see the system design doc, 4.1)
export interface EmailSender {
  send(to: string, subject: string, text: string): Promise<void>;
}

export interface SentEmail {
  to: string;
  subject: string;
  text: string;
}

// Development: print the email, including its link, to the terminal
class ConsoleEmailSender implements EmailSender {
  async send(to: string, subject: string, text: string) {
    console.log(`\n[email] to: ${to}\n[email] subject: ${subject}\n${text}\n`);
  }
}

// Tests: keep emails in memory so a test can read the link inside
export const outbox: SentEmail[] = [];
class MemoryEmailSender implements EmailSender {
  async send(to: string, subject: string, text: string) {
    outbox.push({ to, subject, text });
  }
}

// Production: Phase 6 replaces this with a real provider behind the same interface
export const emailSender: EmailSender =
  config.NODE_ENV === 'test'
    ? new MemoryEmailSender()
    : new ConsoleEmailSender();
