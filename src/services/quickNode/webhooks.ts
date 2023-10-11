import keyBy from 'lodash/keyBy'
import * as quickNodeAccessor from '../../accessors/quickNode'
import { btoa } from 'buffer'
import { logger } from '../../commons/logger'
import { saveDestination, getAllDestinations } from './destinations'
import { saveNotification, getAllNotifications } from './notifications'
import { config } from '../../config'
import {
  ERC1155_APPROVE_FOR_ALL,
  ERC1155_TRANSFER_BATCH,
  ERC1155_TRANSFER_SINGLE,
  ERC20_APPROVE,
  ERC20_TRANSFER,
  ERC721_APPROVE,
  ERC721_APPROVE_FOR_ALL,
  ERC721_TRANSFER,
  SAFE_ETH_RECEIVED,
  SAFE_EXECUTION_FAILURE,
  SAFE_EXECUTION_SUCCESS,
  SAFE_MODULE_EXECUTION_FAILURE,
  SAFE_MODULE_EXECUTION_SUCCESS
} from '../../constants/events'
// import { deleteDestination } from '../../accessors/quickNode/destinations'
// import { deleteNotification } from '../../accessors/quickNode/notifications'

const EXPRESSION = `(tx_logs_topic0=='${SAFE_EXECUTION_SUCCESS}')||(tx_logs_topic0=='${SAFE_EXECUTION_FAILURE}')||(tx_logs_topic0=='${SAFE_MODULE_EXECUTION_SUCCESS}')||(tx_logs_topic0=='${SAFE_MODULE_EXECUTION_FAILURE}')||(tx_logs_topic0=='${ERC20_TRANSFER}')||(tx_logs_topic0=='${ERC20_APPROVE}')||(tx_logs_topic0=='${ERC721_TRANSFER}')||(tx_logs_topic0=='${ERC721_APPROVE}')||(tx_logs_topic0=='${ERC721_APPROVE_FOR_ALL}')||(tx_logs_topic0=='${ERC1155_TRANSFER_SINGLE}')||(tx_logs_topic0=='${ERC1155_TRANSFER_BATCH}')||(tx_logs_topic0=='${ERC1155_APPROVE_FOR_ALL}')||(tx_logs_topic0=='${SAFE_ETH_RECEIVED}')`
const ENCODED_EXPRESSION = btoa(EXPRESSION)

export const hydrateWebhooks = async (): Promise<void> => {
  logger.info('Initializing webhooks')
  const [destinations, notifications] = await Promise.all([getAllDestinations(), getAllNotifications()])

  // await Promise.all(
  //   notifications.map(async (notification) => {
  //     await deleteNotification(notification.quickNodeId)
  //   })
  // )
  // await Promise.all(
  //   destinations.map(async (destination) => {
  //     await deleteDestination(destination.quickNodeId)
  //   })
  // )
  // logger.info('Deleted old webhooks')
  // process.exit(1)

  const networkDestinations = keyBy(destinations, 'networkId')
  const networkNotifications = keyBy(notifications, 'networkId')

  // create new destinations if not exists
  for (const networkId of Object.values(config.networkIds)) {
    if (networkDestinations[networkId] === undefined) {
      const destinationId = await quickNodeAccessor.createDestination(networkId)
      networkDestinations[networkId] = {
        networkId,
        quickNodeId: destinationId
      }
      await saveDestination(networkDestinations[networkId])
      logger.info(`Created destination for network ${networkId}`)
    }
  }

  for (const networkId of Object.values(config.networkIds)) {
    const notification = networkNotifications[networkId]
    if (notification === undefined) {
      const quickNodeId = await quickNodeAccessor.createNotification({
        networkId,
        expression: ENCODED_EXPRESSION,
        destinationIds: [networkDestinations[networkId].quickNodeId]
      })
      await saveNotification({
        networkId,
        quickNodeId
      })
      logger.info(`Created notification for network ${networkId}`)
    } else {
      const quickNodeNotification = await quickNodeAccessor.getNotification(notification.quickNodeId)
      if (quickNodeNotification.expression !== EXPRESSION) {
        await quickNodeAccessor.updateNotification({
          id: notification.quickNodeId,
          networkId,
          expression: ENCODED_EXPRESSION,
          destinationIds: [networkDestinations[networkId].quickNodeId]
        })
        logger.info(`Updated notification for network ${networkId}`)
      }
    }
  }
  logger.info('Webhooks initialized')
}
