import { logger } from '../logger'
import { registerSQSPolling, sendMessagesToQueue } from '../aws/sqs'
import { config } from '../../config'
import { type AppEvents } from '../../enums/events'

const eventCallbackFns = new Map<string, Array<(data: any) => Promise<void>>>()

const QUEUE_URL = config.aws.resources.sqs.EVENT_PROCESSING

export const subscribeToAppEvent = (eventName: string, callbackFn: (data: any) => Promise<void>): void => {
  logger.info(`Subscribing to app event: ${eventName}`)

  if (!eventCallbackFns.has(eventName)) {
    eventCallbackFns.set(eventName, [])
  }

  eventCallbackFns.get(eventName)?.push(callbackFn)
}

export const publishAppEvent = async (eventName: AppEvents, data: any, delayInMs: number = 0): Promise<void> => {
  logger.info(`Publishing app event: ${eventName}`)
  await sendMessagesToQueue(QUEUE_URL, [{ eventName, data }], delayInMs)
}

// export const batchPublishAppEvent = async (eventName: AppEvents, data: any[]): Promise<void> => {
//   logger.info(`Publishing app event: ${eventName}`)
//   const messages = data.map((item) => ({ eventName, data: item }))
//   await sendMessagesToQueue(QUEUE_URL, messages)
// }

export const processAppEvent = async ({ eventName, data }: { eventName: string; data: any }): Promise<void> => {
  logger.info(`Processing app event: ${eventName} for data: ${JSON.stringify(data)}`)

  if (!eventCallbackFns.has(eventName)) {
    logger.info(`No subscribers for app event: ${eventName}`)
  }

  const callbackFns = eventCallbackFns.get(eventName) ?? []
  for (const callbackFn of callbackFns) {
    await callbackFn(data)
  }
}

export const initEventService = (): void => {
  logger.info(`Initializing event service`)
  registerSQSPolling(QUEUE_URL, processAppEvent)
}
