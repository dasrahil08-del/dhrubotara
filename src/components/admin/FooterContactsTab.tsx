"use client";

import { useState } from 'react';
import { ArrowDown, ArrowUp, Phone, Plus, Trash2 } from 'lucide-react';
import { type FooterContact } from '@/lib/types';
import { DEFAULT_FOOTER_CONTACTS, isValidPhone } from '@/lib/useFooterContacts';
import { trackEvent } from '@/lib/analytics';

interface FooterContactsTabProps {
  contacts: FooterContact[];
  loading: boolean;
  addContact: (name: string, phone: string) => Promise<string>;
  removeContact: (id: string) => Promise<void>;
  moveContact: (index: number, direction: 'up' | 'down') => Promise<void>;
  importDefaults: () => Promise<void>;
}

export function FooterContactsTab({
  contacts,
  loading,
  addContact,
  removeContact,
  moveContact,
  importDefaults,
}: FooterContactsTabProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter a name.');
      return;
    }
    if (!isValidPhone(phone)) {
      setFormError('Please enter a valid phone number, e.g. +91 98315 74424.');
      return;
    }
    setFormError(null);
    setAdding(true);
    try {
      const id = await addContact(name, phone);
      trackEvent('admin_action', { action: 'add_footer_contact', footer_contact_id: id });
      setName('');
      setPhone('');
    } catch (err) {
      console.error('Footer contact add failed', err);
      const msg = err instanceof Error ? err.message : String(err);
      alert(`Could not add contact.\n\n${msg}`);
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (contact: FooterContact) => {
    if (!window.confirm(`Remove ${contact.name} from the footer?`)) return;
    setBusyId(contact.id);
    try {
      await removeContact(contact.id);
      trackEvent('admin_action', { action: 'delete_footer_contact', footer_contact_id: contact.id });
    } catch (err) {
      console.error('Footer contact delete failed', err);
      const msg = err instanceof Error ? err.message : String(err);
      alert(`Delete failed.\n\n${msg}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    setBusyId(contacts[index].id);
    try {
      await moveContact(index, direction);
    } catch (err) {
      console.error('Footer contact reorder failed', err);
      const msg = err instanceof Error ? err.message : String(err);
      alert(`Reorder failed.\n\n${msg}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      await importDefaults();
      trackEvent('admin_action', { action: 'import_default_footer_contacts' });
    } catch (err) {
      console.error('Footer contact import failed', err);
      const msg = err instanceof Error ? err.message : String(err);
      alert(`Import failed.\n\n${msg}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <div className="mb-6">
        <h2 className="font-serif text-2xl text-emerald-950">Footer Contacts</h2>
        <p className="text-stone-500 text-sm mt-1">
          These names and phone numbers appear under <strong>Contact Us</strong> at the bottom of every page.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white border border-stone-200 rounded-sm p-4 sm:p-5 shadow-sm mb-8 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <label className="block">
          <span className="block text-xs font-medium text-stone-600 mb-1">Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Susmita Sengupta"
            className="w-full border border-stone-300 rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-emerald-700"
          />
        </label>
        <label className="block">
          <span className="block text-xs font-medium text-stone-600 mb-1">Phone</span>
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98315 74424"
            className="w-full border border-stone-300 rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-emerald-700"
          />
        </label>
        <button
          type="submit"
          disabled={adding}
          className="bg-emerald-800 text-white px-4 py-2 rounded-sm flex items-center justify-center hover:bg-emerald-700 transition-all shadow-sm text-sm cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Plus size={16} className="mr-2" /> {adding ? 'Adding…' : 'Add Contact'}
        </button>
        {formError && <p className="text-sm text-red-600 sm:col-span-3">{formError}</p>}
      </form>

      {loading ? (
        <div className="text-center py-20 text-stone-500">Loading contacts…</div>
      ) : contacts.length === 0 ? (
        <div className="bg-white border border-dashed border-stone-300 rounded-sm py-12 px-6 text-center">
          <Phone size={40} className="mx-auto text-stone-300 mb-3" />
          <p className="font-serif text-lg text-emerald-950 mb-1">No saved contacts yet</p>
          <p className="text-stone-500 text-sm mb-4 max-w-md mx-auto">
            Until you add one, the footer shows the built-in list below. Copy it here to edit or remove names.
          </p>
          <ul className="text-sm text-stone-600 mb-5 space-y-1">
            {DEFAULT_FOOTER_CONTACTS.map((c) => (
              <li key={c.phone}>
                {c.name} &middot; {c.phone}
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={importing}
            onClick={handleImport}
            className="inline-flex items-center bg-emerald-800 text-white px-4 py-2 rounded-sm hover:bg-emerald-700 transition-all text-sm cursor-pointer active:scale-95 disabled:opacity-60"
          >
            {importing ? 'Copying…' : 'Copy these contacts to edit'}
          </button>
        </div>
      ) : (
        <ul className="bg-white border border-stone-200 rounded-sm shadow-sm divide-y divide-stone-100">
          {contacts.map((contact, idx) => {
            const busy = busyId !== null;
            return (
              <li key={contact.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex flex-col">
                  <button
                    type="button"
                    disabled={busy || idx === 0}
                    onClick={() => handleMove(idx, 'up')}
                    aria-label={`Move ${contact.name} up`}
                    className="p-1 text-stone-400 hover:text-emerald-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={busy || idx === contacts.length - 1}
                    onClick={() => handleMove(idx, 'down')}
                    aria-label={`Move ${contact.name} down`}
                    className="p-1 text-stone-400 hover:text-emerald-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown size={16} />
                  </button>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-emerald-950 truncate">{contact.name}</p>
                  <p className="text-sm text-stone-500">{contact.phone}</p>
                </div>
                {busyId === contact.id && (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-emerald-900" />
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(contact)}
                  aria-label={`Remove ${contact.name}`}
                  className="inline-flex items-center justify-center px-3 py-2 border border-red-200 text-red-500 hover:bg-red-50 hover:border-red-400 transition-all rounded-sm disabled:opacity-50 cursor-pointer active:scale-95"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
