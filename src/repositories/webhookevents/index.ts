import { config } from '../../config'
import { getClient } from '../../commons/aws/keyspaces'
import { type IWebhookEvent } from '../../interfaces/webhookEvent'
import { type ITransactionReceipt } from '../../interfaces/transactionReceipt'

const client = getClient(config.aws.resources.keyspaces.WEBHOOK_EVENTS)
const { keyspaceName, tableName } = config.aws.resources.keyspaces.WEBHOOK_EVENTS


export const getWebhookEvent = async (networkId: string, transactionHash: string): Promise<IWebhookEvent> => {
  const response = await client.execute(
    `SELECT * FROM ${keyspaceName}.${tableName} WHERE id = ?`,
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
