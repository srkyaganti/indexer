import { subscribeToAppEvent } from '../../commons/eventService'
import { AppEvents } from '../../enums/events'
import { getErc1155Transfers, getErc20Transfers, getErc721Transfers, getInternalTxs, getNormalTxs } from '../blockExplorer'
import { processWebhookItems } from '../quickNode/processWebhookItems'

export const initIndexingProcessors = (): void => {
  subscribeToAppEvent(AppEvents.BLOCK_EXPLORER_NORMAL_TXS, getNormalTxs)
  subscribeToAppEvent(AppEvents.BLOCK_EXPLORER_INTERNAL_TXS, getInternalTxs)
  subscribeToAppEvent(AppEvents.BLOCK_EXPLORER_ERC20_TRANSFERS, getErc20Transfers)
  subscribeToAppEvent(AppEvents.BLOCK_EXPLORER_ERC721_TRANSFERS, getErc721Transfers)
  subscribeToAppEvent(AppEvents.BLOCK_EXPLORER_ERC1155_TRANSFERS, getErc1155Transfers)
  subscribeToAppEvent(AppEvents.WEBHOOK_EVENTS, processWebhookItems)
}
