import { webMethod, Permissions } from 'wix-web-module';
import { contacts } from 'wix-crm-backend';
import { elevate } from 'wix-auth';

export const getFirstContact = webMethod(Permissions.Anyone, async () => {
  const elevatedQuery = elevate(contacts.queryContacts);
  const result = await elevatedQuery().limit(1).find();
  return result.items[0] || null;
});