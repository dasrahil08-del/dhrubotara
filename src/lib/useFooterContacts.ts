import { useCallback } from 'react';
import { useCollection } from './useCollection';
import { type FooterContact } from './types';

const COLLECTION = 'footerContacts';

// Shown in the footer until the owner saves contacts from the admin dashboard,
// so the live site never shows an empty "Contact Us" column.
export const DEFAULT_FOOTER_CONTACTS: Omit<FooterContact, 'id'>[] = [
  { name: 'Susmita Sengupta', phone: '+91 98315 74424' },
  { name: 'Anindita Dev', phone: '+91 98310 92295' },
  { name: 'Indrani Roy', phone: '+91 62907 95338' },
  { name: 'Ratnamala Sen', phone: '+91 87770 94758' },
];

/** Turns a typed phone number like "+91 98315 74424" into a tel: link target. */
export function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** Accepts digits with optional leading +, spaces, dashes and brackets; 10–15 digits. */
export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

const sortFooterContacts = (items: FooterContact[]): FooterContact[] =>
  [...items].sort((a, b) => {
    const aPriority = a.sortPriority ?? 999;
    const bPriority = b.sortPriority ?? 999;
    if (aPriority !== bPriority) return aPriority - bPriority;
    return a.id.localeCompare(b.id);
  });

export function useFooterContacts() {
  const { data, loading, saveItem, deleteItem, refresh } = useCollection<FooterContact>(
    COLLECTION,
    { sort: sortFooterContacts }
  );

  const nextPriority = useCallback(
    () => data.reduce((max, c) => Math.max(max, c.sortPriority ?? 0), 0) + 1,
    [data]
  );

  const addContact = useCallback(
    async (name: string, phone: string) => {
      const id = `contact-${Date.now()}`;
      await saveItem({ id, name: name.trim(), phone: phone.trim(), sortPriority: nextPriority() });
      return id;
    },
    [saveItem, nextPriority]
  );

  const removeContact = useCallback(
    async (id: string) => {
      await deleteItem(id);
    },
    [deleteItem]
  );

  /** Swaps a contact with its neighbour and renumbers the list 1..n. */
  const moveContact = useCallback(
    async (index: number, direction: 'up' | 'down') => {
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= data.length) return;
      const ordered = [...data];
      [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
      for (const [i, contact] of ordered.entries()) {
        if (contact.sortPriority !== i + 1) {
          await saveItem({ ...contact, sortPriority: i + 1 });
        }
      }
    },
    [data, saveItem]
  );

  /** Copies the built-in default contacts into Firestore so they become editable. */
  const importDefaults = useCallback(async () => {
    const base = Date.now();
    for (const [i, contact] of DEFAULT_FOOTER_CONTACTS.entries()) {
      await saveItem({ id: `contact-${base + i}`, ...contact, sortPriority: i + 1 });
    }
  }, [saveItem]);

  return {
    contacts: data,
    loading,
    addContact,
    removeContact,
    moveContact,
    importDefaults,
    refresh,
  };
}
