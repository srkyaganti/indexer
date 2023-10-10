import { SQSClient, DeleteMessageCommand, SendMessageBatchCommand, ReceiveMessageCommand, type DeleteMessageCommandInput } from '@aws-sdk/client-sqs'
import chunk from 'lodash/chunk'
import { logger } from '../logger'
import { config } from '../../config'
import { v4 as uuidv4 } from 'uuid'
import {type SendMessageBatchRequestEntry} from "@aws-sdk/client-sqs/dist-types/models/models_0";

const sqsClient = new SQSClient({
  region: config.aws.region,
  credentials: {
    accessKeyId: config.aws.accessKeyId,
    secretAccessKey: config.aws.accessKeySecret
  }
})

export const sendMessagesToQueue = async (queueUrl: string, messages: any[], delayInMs: number = 0): Promise<void> => {
  const entries: SendMessageBatchRequestEntry[] = messages.map((message) => ({
    Id: uuidv4(),
    MessageBody: JSON.stringify(message),
    DelaySeconds: Math.floor(delayInMs / 1000)
  }))

  const chunkedEntries = chunk(entries, 10)
  for (const entriesChunk of chunkedEntries) {
    const params = { Entries: entriesChunk, QueueUrl: queueUrl }
    await sqsClient.send(new SendMessageBatchCommand(params))
  }
}

const deleteMsgFromSQS = async (deleteParams: DeleteMessageCommandInput): Promise<void> => {
  try {
    await sqsClient.send(new DeleteMessageCommand(deleteParams))
    logger.info(`Deleted ${JSON.stringify(deleteParams)} successful`)
  } catch (error) {
    logger.error(`Failed To delete ${JSON.stringify(deleteParams)}`, error)
  }
}

const POLL_TIMEOUT = 1000

const pollMessageFromQueue = async (queueUrl: string, callback: (data: any) => Promise<void>): Promise<void> => {
  try {
    logger.info(`Polling message from ${queueUrl}`)

    const receiveMessageCommand = new ReceiveMessageCommand({
      AttributeNames: ['SentTimestamp'],
      MaxNumberOfMessages: 10,
      MessageAttributeNames: ['All'],
      QueueUrl: queueUrl,
      WaitTimeSeconds: 5,
      VisibilityTimeout: 60
    })

    const data = await sqsClient.send(receiveMessageCommand)

    if (data?.Messages?.length === 0) {
      logger.info(`No messages found in ${queueUrl}`)
      setTimeout(() => {
        void pollMessageFromQueue(queueUrl, callback)
      }, POLL_TIMEOUT)
      return
    }

    for (const { ReceiptHandle, Body } of data.Messages ?? []) {
      try {
        if (Body === undefined) {
          continue
        }
        // Parse message body
        const messageBody = JSON.parse(Body)

        // Process message
        await callback(messageBody)

        // Delete message from queue
        const deleteParams = { QueueUrl: queueUrl, ReceiptHandle }
        await deleteMsgFromSQS(deleteParams)
      } catch (error) {
        logger.error(`Failed to process message ${JSON.stringify(Body)}`, error)
      }
    }
    setTimeout(() => {
      void pollMessageFromQueue(queueUrl, callback)
    }, POLL_TIMEOUT)
  } catch (error) {
    logger.error(`Failed to poll message from ${queueUrl}`, error)
    setTimeout(() => {
      void pollMessageFromQueue(queueUrl, callback)
    }, POLL_TIMEOUT)
  }
}

export const registerSQSPolling = (queueUrl: string, callback: (data: any) => Promise<void>): void => {
  try {
    setImmediate(() => {
      void pollMessageFromQueue(queueUrl, callback)
    })
    logger.info(`Registered polling for ${queueUrl}`)
  } catch (error) {
    logger.error(`Failed to register polling for ${queueUrl}`, error)
    throw error
  }
}
