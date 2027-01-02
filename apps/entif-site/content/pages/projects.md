---
{
  'slug': 'projects',
  'title': 'Unified Cognitive Architecture',
  'eyebrow': 'Entif Projects',
  'description': 'Entif’s Unified Cognitive Architecture brings together research and software for machine learning, persistent memory, distributed reasoning and human governance.',
  'status': 'published',
  'updated': '2026-12-19',
  'showcase':
    {
      'hero':
        {
          'eyebrow': 'Entif Projects',
          'title': 'Unified Cognitive Architecture',
          'description': 'What a machine learns during its work can be as valuable as the knowledge it arrived with. Entif is developing an architecture in which memory, reasoning, learning and communication can evolve independently of the models that use them.',
          'supportingText': 'Changing AI providers should never mean forfeiting years of accumulated work.',
          'ctaLabel': 'Explore the architecture',
          'ctaTarget': '#uca-architecture',
          'agencyLabel': 'Human agency',
          'agencyCaption': 'Design objective',
        },
      'stakesIntro':
        {
          'eyebrow': 'Architectural problems',
          'headline': 'What gets lost',
          'emphasis': 'when agents hand off work?',
          'description': 'A model receives a summary of a conversation in which it never participated. Someone has already decided what was worth keeping. The facts it receives might be accurate, but without their sources and qualifications the model has little basis for deciding how to use them.',
        },
      'stakes':
        [
          {
            'id': 'insight',
            'headline': 'Repeated work',
            'description': 'The cost of a forgotten investigation includes every hour and computation spent reconstructing it.',
          },
          {
            'id': 'meaning',
            'headline': 'Loss of provenance',
            'description': 'An agent summarizing a conversation can turn a hypothesis into a fact simply by omitting the words that qualified it.',
          },
          {
            'id': 'mistakes',
            'headline': 'Persistent errors',
            'description': 'Correcting a source document leaves its outdated derivatives intact unless the systems that depend on it identify the change.',
          },
          {
            'id': 'authority',
            'headline': 'Unauthorized action',
            'description': 'Granting an agent access to a tool gives it the ability to affect systems on someone else’s behalf. Its mandate needs to be defined separately.',
          },
          {
            'id': 'concentration',
            'headline': 'Dependence on providers',
            'description': 'The supplier of an AI service can acquire considerable leverage over customers whose operations depend on its proprietary memory.',
          },
        ],
      'pivot':
        {
          'eyebrow': 'Cumulative intelligence',
          'headline': 'Building upon',
          'emphasis': 'what we already know',
          'description': 'A scientist reading a colleague’s work has access to the results, the methods and the evidence without having to repeat the entire experiment. We want intelligent machines to participate in that same cumulative process, with the means to check and revise what they inherit.',
        },
      'architecture':
        {
          'eyebrow': 'System explorer',
          'headline': 'The seven systems',
          'description': 'Explore the seven constituent systems, their respective roles and the principles governing their design.',
          'systems':
            [
              {
                'id': 'rosetta',
                'name': 'Rosetta',
                'promise': 'Semantic interoperability',
                'category': 'Open protocol',
                'detail': 'Rosetta defines a shared representation for knowledge and action, distinguishing observations from interpretations and recording provenance, rights and transformations.',
                'principle': 'The protocol belongs to the public commons; no single implementation determines what its representations mean.',
                'projectSlug': 'rosetta',
                'headline': 'A common language for machines',
              },
              {
                'id': 'bilqis',
                'name': 'Bilqis',
                'promise': 'Developmental learning',
                'category': 'Model research',
                'detail': 'Bilqis investigates whether giving a model structured semantic relationships during development reduces the computation required to learn those relationships from data.',
                'principle': 'Comparisons with conventional learning test whether the added structure improves relational and compositional generalization.',
                'projectSlug': 'bilqis',
                'headline': 'Does meaning have to be inferred from scratch?',
              },
              {
                'id': 'gnosis',
                'name': 'GNOSIS',
                'promise': 'Reusable computation',
                'category': 'Cognitive runtime',
                'detail': 'GNOSIS records the dependencies of a computation along with its results. A graph of those relationships allows changes to propagate to the work they invalidate.',
                'principle': 'Saving a result alone is insufficient; the conditions that made it valid must also be known.',
                'headline': 'When is an answer still valid?',
              },
              {
                'id': 'akasha',
                'name': 'Akasha',
                'promise': 'Persistent memory',
                'category': 'Memory architecture',
                'detail': 'Akasha maintains memory and procedures across agents and models, tracing them back to the sources from which they were derived. That lineage is essential when a source is corrected or revoked.',
                'principle': 'Graph representations must remain reconstructible from their authoritative records.',
                'projectSlug': 'akasha',
                'headline': 'The history behind a memory',
              },
              {
                'id': 'codito',
                'name': 'Codito',
                'promise': 'Cognitive orchestration',
                'category': 'Cognitive composition',
                'detail': 'Codito studies the orchestration of cognitive work across the architecture. Its metacognitive atlas relates the evidence behind decisions to other work that depends on them, preserving disagreement among participants.',
                'principle': 'Participants may reach different conclusions from the same evidence; disagreement is itself worth preserving.',
                'projectSlug': 'codito',
                'headline': 'Connecting conclusions to their evidence',
              },
              {
                'id': 'indranet',
                'name': 'IndraNet',
                'promise': 'Distributed cooperation',
                'category': 'Network architecture',
                'detail': 'IndraNet defines cooperation among independently governed participants, called Jewels, which exchange knowledge with its qualifications across digital and physical contexts.',
                'principle': 'Participants retain their own identities, rights and operating boundaries.',
                'projectSlug': 'indranet',
                'headline': 'A network without a common governor',
              },
              {
                'id': 'guard-tripwire',
                'name': 'Guard / TripWire',
                'promise': 'Authorization and intervention',
                'category': 'Safety architecture',
                'detail': 'Guard governs the authority under which agents act. TripWire provides a separate avenue for intervention when an agent’s own safeguards fail.',
                'principle': 'Authorization to act remains separate from the generation of a recommendation.',
                'headline': 'Who has the authority to act?',
              },
            ],
        },
      'responsesIntro':
        {
          'eyebrow': 'Research and design',
          'headline': 'The problems that shape our designs',
          'description': 'The following examples connect particular problems to the parts of the architecture concerned with resolving them.',
        },
      'responses':
        [
          {
            'id': 'meaning',
            'etrIds': ['ETR-2026-01', 'ETR-2026-04'],
            'question': 'Semantic continuity',
            'concern': 'One system reports a possible diagnosis; another translates the finding into its own vocabulary. Can a recipient recover the original statement and its uncertainty?',
            'response': 'Rosetta represents source and interpretation separately so transformations remain traceable. Bilqis investigates how a model learns the underlying relationships.',
            'contributors': ['Rosetta', 'Bilqis'],
          },
          {
            'id': 'inheritance',
            'etrIds': [],
            'question': 'Validity of inherited knowledge',
            'concern': 'A previous analysis used a particular exchange rate. Which of its results can still be used after that rate changes?',
            'response': 'GNOSIS retains the conditions under which prior computation remains valid. Rosetta records the provenance of the resulting knowledge.',
            'contributors': ['GNOSIS', 'Rosetta'],
          },
          {
            'id': 'memory',
            'etrIds': [],
            'question': 'Correction of persistent memory',
            'concern': 'A revised operating manual supersedes an old instruction. Where is that instruction still being used?',
            'response': 'Source lineage identifies which persistent records and computations need correction or invalidation.',
            'contributors': ['Akasha', 'GNOSIS'],
          },
          {
            'id': 'authority',
            'etrIds': ['ETR-2026-02', 'ETR-2026-07'],
            'question': 'Delegated authority',
            'concern': 'An agent with access to an account may be technically capable of spending money beyond the amount its operator approved.',
            'response': 'The design requires explicit authorization for consequential actions and a means of intervention independent of the agent.',
            'contributors': ['Guard', 'TripWire'],
          },
          {
            'id': 'concentration',
            'etrIds': [],
            'question': 'Control of shared knowledge',
            'concern': 'Two independent institutions have solved related problems. Each would benefit from the other’s findings without surrendering control of its own work.',
            'response': 'Reusable computations and independent participants provide a basis for exchanging knowledge without a common owner.',
            'contributors': ['GNOSIS', 'IndraNet'],
          },
          {
            'id': 'culture',
            'etrIds': [],
            'question': 'Inherited norms and procedures',
            'concern': 'A procedure written for one institution may embed customs or rules that have no authority in another.',
            'response': 'The architecture preserves the sources of inherited procedures, competing interpretations and the scope of each participant’s authority.',
            'contributors': ['Codito', 'Akasha', 'Rosetta', 'Guard'],
          },
        ],
      'scenario':
        {
          'eyebrow': 'Example application',
          'headline': 'Planning for a storm',
          'description': 'Suppose a city receives a severe weather warning. Its weather stations disagree about local conditions, some of its maps are out of date, and emergency services need to decide which neighborhoods to evacuate.',
          'steps':
            [
              {
                'systemId': 'indranet',
                'description': 'Receives observations from weather stations and other independent sources.',
              },
              {
                'systemId': 'rosetta',
                'description': 'Records who supplied each reading and distinguishes it from an inference.',
              },
              {
                'systemId': 'bilqis',
                'description': 'Interprets the relationships between readings, locations and conditions.',
              },
              {
                'systemId': 'gnosis',
                'description': 'Reuses calculations whose inputs remain valid and reevaluates changed inputs.',
              },
              {
                'systemId': 'akasha',
                'description': 'Retrieves earlier observations, revised maps and corrections.',
              },
              {
                'systemId': 'codito',
                'description': 'Relates alternative response plans to the available evidence.',
              },
              {
                'systemId': 'guard-tripwire',
                'description': 'Checks who may authorize the response and allows independent intervention.',
              },
            ],
          'conclusion': 'City officials make the decision with access to the competing recommendations and the evidence behind them.',
        },
      'closing':
        {
          'eyebrow': 'Further reading',
          'headline': 'Research behind',
          'emphasis': 'the architecture',
          'description': 'The publications below develop the ideas explored here in greater depth, including the problems that motivated our work on semantic continuity and delegated authority.',
          'supportingText': 'Follow the links in the system explorer to learn more about individual projects.',
          'ctaLabel': 'Back to architecture overview',
          'ctaTarget': '#uca-hero',
        },
    },
}
---
