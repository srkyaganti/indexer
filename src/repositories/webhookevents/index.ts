import { config } from '../../config'
import { getClient } from '../../commons/aws/keyspaces'
import { type IWebhookEvent } from '../../interfaces/webhookEvent'
import { type ITransactionReceipt } from '../../interfaces/transactionReceipt'
import chunk from 'lodash/chunk'

const client = getClient(config.aws.resources.keyspaces.WEBHOOK_EVENTS)
const { keyspaceName, tableName } = config.aws.resources.keyspaces.WEBHOOK_EVENTS

export const addWebhookEvents = async (events: IWebhookEvent[]): Promise<void> => {
  if (events.length === 1) {
    const id = `${events[0].networkId}#${events[0].transactionHash}`
    const transactionReceipt = btoa(JSON.stringify(events[0].receipt))
    await client.execute(`INSERT INTO ${keyspaceName}.${tableName} (id, receipt) VALUES ('${id}', '${transactionReceipt}') IF NOT EXISTS;`)
    return
  }

  const chunks = chunk(events, 25) // TODO: find ideal chunk size

  for (const chunk of chunks) {
    const statements = chunk.map((event) => {
      const id = `${event.networkId}#${event.transactionHash}`
      const transactionReceipt = JSON.stringify(event.receipt)
      return `INSERT INTO ${keyspaceName}.${tableName} (id, receipt) VALUES ('${id}', '${transactionReceipt}') IF NOT EXISTS`
    })
    await client.execute(`BEGIN BATCH ` + `${statements.join(';')}` + ` APPLY BATCH;`)
  }
}

export const getWebhookEvent = async (networkId: string, transactionHash: string): Promise<IWebhookEvent> => {
  const response = await client.execute(
    `SELECT * FROM ${config.aws.resources.keyspaces.WEBHOOK_EVENTS.keyspaceName}.${config.aws.resources.keyspaces.WEBHOOK_EVENTS.tableName} WHERE id = ?`,
    [`${networkId}#${transactionHash}`]
  )

  if (response.rows.length === 0) {
    throw new Error(`Webhook event not found for transaction ${transactionHash}`)
  }

  return {
    networkId,
    transactionHash,
    receipt: JSON.parse(atob(response.rows[0].receipt)) as ITransactionReceipt
  }
}
