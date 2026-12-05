import * as pulumi from '@pulumi/pulumi';
import * as gcp from '@pulumi/gcp';
export type Settings = {project:string; projectNumber:string; location:string; repositoryId:string; ownerId:string; repository:string};
export function provision(s:Settings){
  if(!/^\d+$/.test(s.projectNumber)||!/^\d+$/.test(s.repositoryId)||!/^\d+$/.test(s.ownerId)) throw Error('Immutable numeric project, repository and owner IDs required');
  if(s.repository!=='nick-codes/flock-of-wonder') throw Error('Unexpected source repository');
  if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(s.project)) throw Error('Invalid GCP project ID');
  const provider = new gcp.Provider('bootstrap-gcp',{project:s.project});
  const opts={provider,protect:true};
  const bucket=(suffix:string)=>new gcp.storage.Bucket('state-'+suffix,{
    name:s.project+'-fow-state-'+suffix,project:s.project,location:s.location,
    uniformBucketLevelAccess:true,publicAccessPrevention:'enforced',forceDestroy:false,
    versioning:{enabled:true}
  },opts);
  const admin=bucket('bootstrap');
  const ring=new gcp.kms.KeyRing('state-keyring',{project:s.project,location:s.location,name:'fow-pulumi'},opts);
  const configs:Record<string,unknown>={};
  for(const environment of ['staging','production']){
    const storage=bucket(environment);
    const key=new gcp.kms.CryptoKey('state-key-'+environment,{
      name:'fow-'+environment,keyRing:ring.id,rotationPeriod:'7776000s'
    },opts);
    const sa=new gcp.serviceaccount.Account('deploy-'+environment,{
      project:s.project,accountId:'fow-infra-'+environment,displayName:'Flock of Wonder '+environment+' infrastructure CI'
    },opts);
    const pool=new gcp.iam.WorkloadIdentityPool('pool-'+environment,{
      project:s.project,workloadIdentityPoolId:'fow-'+environment,displayName:'Flock of Wonder '+environment
    },opts);
    const subject=s.ownerId+'-'+s.repositoryId+'-'+environment;
    const oidc=new gcp.iam.WorkloadIdentityPoolProvider('github-'+environment,{
      project:s.project,workloadIdentityPoolId:pool.workloadIdentityPoolId,workloadIdentityPoolProviderId:'github',
      displayName:'GitHub Actions main infra workflow',
      attributeMapping:{'google.subject':"assertion.repository_owner_id + '-' + assertion.repository_id + '-' + assertion.environment"},
      attributeCondition:`assertion.repository_id == "${s.repositoryId}" && assertion.repository_owner_id == "${s.ownerId}" && assertion.ref == "refs/heads/main" && assertion.environment == "${environment}" && assertion.workflow_ref == "${s.repository}/.github/workflows/infra.yml@refs/heads/main"`,
      oidc:{issuerUri:'https://token.actions.githubusercontent.com'}
    },opts);
    const member=pulumi.interpolate`serviceAccount:${sa.email}`;
    new gcp.serviceaccount.IAMMember('wif-'+environment,{
      serviceAccountId:sa.name,role:'roles/iam.workloadIdentityUser',
      member:pulumi.interpolate`principal://iam.googleapis.com/projects/${s.projectNumber}/locations/global/workloadIdentityPools/${pool.workloadIdentityPoolId}/subject/${subject}`
    },opts);
    new gcp.storage.BucketIAMMember('objects-'+environment,{bucket:storage.name,role:'roles/storage.objectAdmin',member},opts);
    new gcp.storage.BucketIAMMember('bucket-read-'+environment,{bucket:storage.name,role:'roles/storage.legacyBucketReader',member},opts);
    new gcp.kms.CryptoKeyIAMMember('key-'+environment,{cryptoKeyId:key.id,role:'roles/cloudkms.cryptoKeyEncrypterDecrypter',member},opts);
    configs[environment]={
      GCP_PROJECT:s.project,
      GCP_WIF_PROVIDER:pulumi.interpolate`projects/${s.projectNumber}/locations/global/workloadIdentityPools/${pool.workloadIdentityPoolId}/providers/${oidc.workloadIdentityPoolProviderId}`,
      GCP_DEPLOY_SA:sa.email,PULUMI_STATE_BUCKET:storage.name,
      PULUMI_SECRETS_PROVIDER:pulumi.interpolate`gcpkms://${key.id}`
    };
  }
  return {bootstrapBucket:admin.name,environments:configs};
}
