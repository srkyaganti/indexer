import { httpClient } from '../../commons/http'
import { config } from '../../config'

const URL = 'https://api.quicknode.com/quickalerts/rest/v1/destinations'

export const createDestination = async (networkId: string): Promise<string> => {
  const response = await httpClient.post(
    URL,
    {
      name: `indexer-${config.env}-${networkId}`,
      to_url: `${config.serviceUrl}/api/v1/webhooks/quicknode/${networkId}`,
      webhook_type: 'POST',
      service: 'webhook',
      payload_type: 5
    },
    {
      headers: {
        'x-api-key': config.quickNode.apiKey
      }
    }
  )

  if (response.status !== 201) {
    throw new Error('Could not create destination')
  }

  return response.data.id
}

export interface IQuickNodeDestination {
  id: string
  createdAt: string
  updatedAt: string
  name: string
  url: string
  webhookType: string
  service: string
  token: string
  payloadType: number
}

export const getAllDestinations = async (): Promise<IQuickNodeDestination[]> => {
  const response = await httpClient.get(URL, {
    headers: {
      'x-api-key': config.quickNode.apiKey
    }
  })

  if (response.status !== 200) {
    throw new Error('Could not create destination')
  }

  return (response.data ?? []).map(
    (e: {
      id: string
      created_at: string
      updated_at: string
      name: string
      to: string
      webhook_type: string
      service: string
      token: string
      payload_type: string
    }) => ({
      id: e.id,
      createdAt: e.created_at,
      updatedAt: e.updated_at,
      name: e.name,
      url: e.to,
      webhookType: e.webhook_type,
      service: e.service,
      token: e.token,
      payloadType: e.payload_type
    })
  )
}

export const deleteDestination = async (destinationId: string): Promise<void> => {
  const response = await httpClient.delete(`${URL}/${destinationId}`, {
    headers: {
      'x-api-key': config.quickNode.apiKey
    }
  })

  if (response.status !== 200) {
    throw new Error('Could not create destination')
  }
}
