import { type ITransactionReceiptLog } from './transactionLog'

export interface ITransactionReceipt {
  blockHash: string
  blockNumber: string // hex string
  from: string
  logs: ITransactionReceiptLog[]
  status: string // hex string
  to: string
  transactionHash: string
  transactionIndex: string // hex string
  type: string // hex string
}
