const pulumi = require('@pulumi/pulumi');
const fs = require('node:fs');
const path = require('node:path');
if (!process.env.FOW_TEST_TRACE || !process.env.PULUMI_BACKEND_URL?.startsWith('file://')) {
  throw new Error('Language host mocks are restricted to disposable local test backends');
}
pulumi.runtime.setMocks({
  newResource(args) {
    fs.appendFileSync(process.env.FOW_TEST_TRACE, JSON.stringify({type:args.type,name:args.name})+'\n');
    return {id:args.name+'_mock',state:{...args.inputs,name:args.inputs.name??args.name,email:args.inputs.accountId?args.inputs.accountId+'@test.iam.gserviceaccount.com':undefined}};
  },
  call(args) { return args.inputs; }
}, process.env.FOW_TEST_PROJECT, process.env.FOW_TEST_STACK, true);
