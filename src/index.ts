import server from './server'
import { initEventService } from './commons/eventService'
import { initTokenCache } from './services/tokenService'
import { hydrateAccounts } from './services/accountService'
import { initIndexingProcessors } from './services/indexing/indexingProcessor'
import { hydrateWebhooks } from './services/quickNode/webhooks'

void (async (): Promise<void> => {
  await initTokenCache()
  await hydrateAccounts()
  await hydrateWebhooks()
  initEventService()
  initIndexingProcessors()
  await server.init()
})()
