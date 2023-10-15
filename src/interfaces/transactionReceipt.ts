import { type ITransactionReceiptLog } from './transactionLog'

export interface ITransactionReceipt {
  logs: ITransactionReceiptLog[]
  transactionHash: string
}
