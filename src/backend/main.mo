import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import UserApproval "mo:caffeineai-user-approval/approval";
import MixinUserApproval "mo:caffeineai-user-approval/MixinUserApproval";
import Expose "mo:caffeineai-oql/Expose";
import InferenceApi "mixins/inference-api";
import ApiDocMixin "mixins/api-doc";

actor {
  let accessControlState : AccessControl.AccessControlState;
  include MixinAuthorization(accessControlState, null);

  let approvalState : UserApproval.UserApprovalState;
  include MixinUserApproval(accessControlState, approvalState);

  // Backend-path AI poster copy, open to every visitor with a shared usage limit.
  include InferenceApi();

  // No queryable business data is persisted: only auth/approval state.
  include Expose({ entities = [] });

  include ApiDocMixin();
};
