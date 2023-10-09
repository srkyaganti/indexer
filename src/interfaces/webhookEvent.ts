import { type ITransactionReceipt } from './transactionReceipt'

export interface IWebhookEvent {
  networkId: string
  transactionHash: string
  receipt: ITransactionReceipt
}
