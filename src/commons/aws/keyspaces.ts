import cassandra, { type Client } from 'cassandra-driver'
import fs from 'fs'
import { config, type IKeyspacesConfig } from '../../config'

const cert = fs.readFileSync('./resources/aws/keyspaces/sf-class2-root.crt', 'utf-8')

export const getClient = (input: IKeyspacesConfig): Client => {
  const auth = new cassandra.auth.PlainTextAuthProvider(input.serviceUsername, input.servicePassword)
  const host = `cassandra.${config.aws.region}.amazonaws.com`

  const sslOptions = {
    ca: [cert],
    host,
    rejectUnauthorized: true
  }

  return new cassandra.Client({
    queryOptions: { consistency: cassandra.types.consistencies.localQuorum },
    contactPoints: [host],
    localDataCenter: config.aws.region,
    authProvider: auth,
    sslOptions,
    protocolOptions: { port: 9142 },
    keyspace: input.keyspaceName
  })
}
