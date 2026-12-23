import { TableClient } from '@azure/data-tables';

export const TABLE = 'AcademyAccounts';
export function statusOf(error) {
  return Number(error?.statusCode || error?.status || error?.response?.status || 0);
}
export function isRace(error) {
  return [404, 409, 412].includes(statusOf(error));
}

let opening;
export function openAccountTable() {
  if (!opening) {
    opening = (async () => {
      if (!process.env.ACADEMY_STORAGE) throw new Error('missing storage configuration');
      const open = maxRetries => TableClient.fromConnectionString(process.env.ACADEMY_STORAGE, TABLE, {
        retryOptions: { maxRetries },
      });
      const client = open(3);
      try { await client.createTable(); }
      catch (error) { if (statusOf(error) !== 409) throw error; }
      return new AccountTable(client, open(0));
    })().catch(error => { opening = undefined; throw error; });
  }
  return opening;
}

// All caller-supplied identifiers have already been mapped to internal PK/RK values.
// The prefix argument is a constant chosen by the service.
export class AccountTable {
  // The second client tries once. It carries the writes a child should never wait for: repeating
  // a refused write three times takes about five seconds, and she would sit in front of the entrance meanwhile.
  constructor(client, single=client) { this.client = client; this.single = single; }
  async get(pk,rk) {
    try { return await this.client.getEntity(pk,rk); }
    catch (error) { if (statusOf(error) === 404) return null; throw error; }
  }
  // `before` is another constant of the service. It ends the range earlier than the prefix does.
  async list(pk, prefix='', limit=Infinity, after='', before='') {
    const escaped = pk.replaceAll("'","''");
    const end = before || (prefix && prefix.slice(0,-1)+String.fromCharCode(prefix.charCodeAt(prefix.length-1)+1));
    const filter = "PartitionKey eq '"+escaped+"'" + (prefix ? " and RowKey ge '"+prefix+"'" : '') + (end ? " and RowKey lt '"+end+"'" : '');
    const afterFilter=after ? " and RowKey gt '"+after.replaceAll("'","''")+"'" : '';
    const rows = [];
    for await (const row of this.client.listEntities({queryOptions:{filter:filter+afterFilter}})) {
      rows.push(row);
      if (rows.length>=limit) break;
    }
    return rows;
  }
  async remove(pk,rk,etag) { return this.client.deleteEntity(pk,rk,{etag}); }
  async transaction(actions, once=false) { return (once ? this.single : this.client).submitTransaction(actions); }
}
