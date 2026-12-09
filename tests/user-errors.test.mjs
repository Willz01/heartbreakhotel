import {test} from 'node:test';
import assert from 'node:assert/strict';
import {userErrorMessage,UserInputError} from '../src/user-errors.ts';
test('raw SDK codes, paths and internal messages never appear to visitors',()=>{
 for(const action of ['sign-in','register','delete-account','profile','vote','story','reply','bookmark','report','reset-password','ghost','load','load-profile','sign-out','chart']){
  const message=userErrorMessage({code:'permission-denied',message:'Firebase: projects/internal/secret failed (permission-denied)'},action);
  assert.doesNotMatch(message,/Firebase|permission-denied|projects\/|secret/);
  assert.ok(message.length>10);
  assert.doesNotMatch(userErrorMessage(new Error('SDK internal failure'),action),/SDK|internal/);
 }
});
test('login errors avoid revealing whether an email has an account',()=>{
 assert.equal(userErrorMessage({code:'auth/user-not-found'},'sign-in'),userErrorMessage({code:'auth/wrong-password'},'sign-in'));
 assert.match(userErrorMessage({code:'auth/invalid-credential'},'delete-account'),/password doesn’t look right/);
 assert.match(userErrorMessage({code:'auth/invalid-email'},'register'),/valid email/);
});
test('connection, throttling and expired sessions explain the next action',()=>{
 assert.match(userErrorMessage({code:'auth/network-request-failed'},'vote'),/internet connection/);
 assert.match(userErrorMessage({code:'auth/too-many-requests'},'sign-in'),/wait a moment/);
 assert.match(userErrorMessage({code:'auth/requires-recent-login'},'delete-account'),/sign in again/);
});
test('only explicitly trusted input-validation messages can pass through unchanged',()=>{
 assert.equal(userErrorMessage(new UserInputError('Keep your bio to 240 characters or fewer.'),'profile'),'Keep your bio to 240 characters or fewer.');
 assert.notEqual(userErrorMessage(new Error('Keep your bio to 240 characters or fewer.'),'profile'),'Keep your bio to 240 characters or fewer.');
});
