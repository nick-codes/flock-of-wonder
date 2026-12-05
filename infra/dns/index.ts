import * as pulumi from '@pulumi/pulumi';
import {desired,Stack} from './spec';
import {provisionDns} from './resources';
const stack=pulumi.getStack();
if(stack!=='staging'&&stack!=='production')throw Error('Unsupported stack');
const result=provisionDns(desired(stack as Stack,process.env));
export const records=result.records;
export const rulesets=result.rulesets;
