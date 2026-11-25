-- CRM: allow 'enthusiast' as a contact type (#341).
-- Drops and re-adds the check constraint under the same name, so it is safe to re-run.

alter table public.crm_contacts
  drop constraint if exists crm_contacts_contact_type_check;

alter table public.crm_contacts
  add constraint crm_contacts_contact_type_check
  check (contact_type = any (array['artist', 'shop', 'supplier', 'investor', 'media', 'convention', 'enthusiast', 'other']));
