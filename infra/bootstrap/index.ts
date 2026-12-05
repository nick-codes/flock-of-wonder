import * as pulumi from '@pulumi/pulumi';
import {provision} from './resources';
const c=new pulumi.Config();
const result=provision({project:c.require('project'),projectNumber:c.require('projectNumber'),location:c.require('location'),repositoryId:c.require('repositoryId'),ownerId:c.require('ownerId'),repository:c.require('repository')});
export const bootstrapBucket=result.bootstrapBucket;
export const environments=result.environments;
