import { PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb'
import { config } from '../../config'
import { docClient } from '../../commons/aws/dynamoDb'
import { type IDestination } from '../../interfaces/destination'

export const getAllDestinations = async (): Promise<IDestination[]> => {
  const command = new ScanCommand({
    ProjectionExpression: 'networkId, quickNodeId',
    TableName: config.aws.resources.dynamodb.QUICKNODE_DESTINATIONS.tableName
  })

  const response = await docClient.send(command)

  return (response.Items ?? []).map((item) => ({
    networkId: item.networkId as string,
    quickNodeId: item.quickNodeId as string
  }))
}

export const saveDestination = async (destination: IDestination): Promise<void> => {
  const command = new PutCommand({
    TableName: config.aws.resources.dynamodb.QUICKNODE_DESTINATIONS.tableName,
    Item: destination
  })

  await docClient.send(command)
}
